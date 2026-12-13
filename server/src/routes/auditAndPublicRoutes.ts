import { Router } from 'express';
import { CustodyEvent } from '../models/CustodyEvent.js';
import { FlagEvent } from '../models/FlagEvent.js';
import { IN_FLIGHT_PLEDGE_STATUSES, Pledge } from '../models/Pledge.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { WarehouseReceipt } from '../models/WarehouseReceipt.js';
import {
  requireAuth,
  requireRole,
  sendError,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { seedDatabase } from '../seed.js';
import { findReceiptByIdOrNumber } from '../services/custodyLedger.js';
import {
  buildCanonicalReceipt,
  canonicalStringify,
  computeReceiptFingerprint,
  generateEd25519KeyPair,
  verifyCustodyChain,
  verifySignatureEd25519,
} from '../utils/crypto.js';

const router = Router();
const publicVerifyLimiter = createRateLimiter(10, 60_000);

// ── Audit Routes ─────────────────────────────────────────────────────────────
router.get('/audit/flags', requireAuth, async (req, res, next) => {
  try {
    const type = String(req.query.type ?? '').trim();
    const actor = String(req.query.actor ?? '').trim();
    const from = String(req.query.from ?? '').trim();
    const to = String(req.query.to ?? '').trim();

    const filter: Record<string, unknown> = {};
    if (type && type !== 'all') filter.type = type;
    if (actor) {
      const regex = new RegExp(actor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ actorName: regex }, { lenderOrgName: regex }, { receiptNumber: regex }];
    }
    if (from || to) {
      const range: Record<string, string> = {};
      if (from) range.$gte = new Date(from).toISOString();
      if (to) range.$lte = new Date(`${to}T23:59:59.999Z`).toISOString();
      filter.timestamp = range;
    }

    const flags = await FlagEvent.find(filter).sort({ timestamp: -1 }).lean();
    res.json({ flags, total: flags.length });
  } catch (err) {
    next(err);
  }
});

router.get('/audit/chain-health', requireAuth, async (_req, res, next) => {
  try {
    const receipts = await WarehouseReceipt.find().sort({ receiptNumber: 1 }).lean();
    const events = await CustodyEvent.find().sort({ sequence: 1 }).lean();

    const eventsByReceipt = new Map<string, typeof events>();
    for (const ev of events) {
      const arr = eventsByReceipt.get(ev.receiptNumber) ?? [];
      arr.push(ev);
      eventsByReceipt.set(ev.receiptNumber, arr);
    }

    const results = receipts.map((r) => {
      const chain = eventsByReceipt.get(r.receiptNumber) ?? [];
      const canonical = buildCanonicalReceipt({
        receiptNumber: r.receiptNumber,
        commodity: r.commodity,
        quantityMT: r.quantityMT,
        warehouseLocation: r.warehouseLocation,
        declaredValueINR: r.declaredValueINR,
        issuerName: r.issuerName,
        issuedAt: r.issuedAt,
      });
      const fingerprintValid = computeReceiptFingerprint(canonical) === r.receiptFingerprint;
      const signatureValid = verifySignatureEd25519(
        canonicalStringify(canonical),
        r.signature,
        r.publicKey,
      );
      const chainVerification = verifyCustodyChain(
        chain.map((e) => ({
          sequence: e.sequence,
          prevHash: e.prevHash,
          eventType: e.eventType,
          actorName: e.actorName,
          timestamp: e.timestamp,
          payload: (e.payload ?? {}) as Record<string, unknown>,
          hash: e.hash,
        })),
      );

      const healthy = fingerprintValid && signatureValid && chainVerification.valid;
      return {
        receiptId: String(r._id),
        receiptNumber: r.receiptNumber,
        commodity: r.commodity,
        status: r.status,
        eventCount: chain.length,
        fingerprintValid,
        signatureValid,
        chainVerification,
        healthy,
      };
    });

    const [verifiedCount, blockedFlagsCount] = await Promise.all([
      Promise.resolve(results.filter((r) => r.healthy).length),
      FlagEvent.countDocuments(),
    ]);
    res.json({
      totalReceipts: results.length,
      verifiedCount,
      brokenCount: results.length - verifiedCount,
      blockedFlagsCount,
      receipts: results,
    });
  } catch (err) {
    next(err);
  }
});

// ── Proof Pack Export (The Wow Feature) ──────────────────────────────────────
router.post('/proofpack/:receiptId', requireAuth, async (req, res, next) => {
  try {
    const receipt = await findReceiptByIdOrNumber(String(req.params.receiptId));
    if (!receipt) {
      sendError(res, 404, 'RECEIPT_NOT_FOUND', 'Warehouse receipt not found.');
      return;
    }

    const events = await CustodyEvent.find({ receiptNumber: receipt.receiptNumber })
      .sort({ sequence: 1 })
      .lean();

    const canonicalReceipt = buildCanonicalReceipt({
      receiptNumber: receipt.receiptNumber,
      commodity: receipt.commodity,
      quantityMT: receipt.quantityMT,
      warehouseLocation: receipt.warehouseLocation,
      declaredValueINR: receipt.declaredValueINR,
      issuerName: receipt.issuerName,
      issuedAt: receipt.issuedAt,
    });

    const filename = `proofpack-${receipt.receiptNumber}.json`;
    const bundle = {
      pledgelock_version: '1.0',
      exported_at: new Date().toISOString(),
      receipt: canonicalReceipt,
      fingerprint: receipt.receiptFingerprint,
      signature: receipt.signature,
      public_key: receipt.publicKey,
      custody_chain: events.map((ev) => ({
        sequence: ev.sequence,
        prevHash: ev.prevHash,
        hash: ev.hash,
        eventType: ev.eventType,
        timestamp: ev.timestamp,
        actor: ev.actorName,
        payload: ev.payload,
      })),
      verification_instructions: `node verify-proofpack.js ${filename}`,
    };

    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

// ── Public Registry Check (No Auth, 10 req/min per IP) ───────────────────────
router.get('/registry/check', publicVerifyLimiter, async (req, res, next) => {
  try {
    const query = String(req.query.fingerprint ?? '').trim();
    if (!query) {
      sendError(res, 400, 'MISSING_FINGERPRINT', 'Provide a receipt fingerprint query parameter.');
      return;
    }

    const receipt =
      (await WarehouseReceipt.findOne({ receiptFingerprint: query }).lean()) ??
      (await WarehouseReceipt.findOne({ receiptNumber: query.toUpperCase() }).lean());

    const checkedAt = new Date().toISOString();

    if (!receipt) {
      sendError(
        res,
        404,
        'FINGERPRINT_NOT_FOUND',
        'No warehouse receipt matches that fingerprint in PledgeLock.',
        { checkedAt },
      );
      return;
    }

    const canonical = buildCanonicalReceipt({
      receiptNumber: receipt.receiptNumber,
      commodity: receipt.commodity,
      quantityMT: receipt.quantityMT,
      warehouseLocation: receipt.warehouseLocation,
      declaredValueINR: receipt.declaredValueINR,
      issuerName: receipt.issuerName,
      issuedAt: receipt.issuedAt,
    });
    const actualFingerprint = computeReceiptFingerprint(canonical);
    const sigValid = verifySignatureEd25519(
      canonicalStringify(canonical),
      receipt.signature,
      receipt.publicKey,
    );

    if (actualFingerprint !== receipt.receiptFingerprint || !sigValid) {
      res.json({
        status: 'TAMPERED',
        checkedAt,
        receiptNumber: receipt.receiptNumber,
        expectedFingerprint: receipt.receiptFingerprint,
        actualFingerprint,
      });
      return;
    }

    const activePledge = await Pledge.findOne({
      receiptFingerprint: receipt.receiptFingerprint,
      status: { $in: [...IN_FLIGHT_PLEDGE_STATUSES] },
    }).lean();

    if (activePledge) {
      res.json({
        status: 'PLEDGED',
        checkedAt,
        receiptNumber: receipt.receiptNumber,
        fingerprint: receipt.receiptFingerprint,
        lenderOrgName: activePledge.lenderOrgName,
        pledgedAt: activePledge.pledgedAt,
        workflowState: activePledge.status,
      });
      return;
    }

    res.json({
      status: 'NOT_PLEDGED',
      checkedAt,
      receiptNumber: receipt.receiptNumber,
      fingerprint: receipt.receiptFingerprint,
      commodity: receipt.commodity,
    });
  } catch (err) {
    next(err);
  }
});

// ── Settings Routes ──────────────────────────────────────────────────────────
router.get('/settings/keys', requireAuth, async (_req, res, next) => {
  try {
    const settings = await SystemSettings.findOne({ key: 'singleton' }).lean();
    if (!settings) {
      sendError(res, 404, 'SETTINGS_NOT_FOUND', 'System settings not initialized.');
      return;
    }
    res.json({
      activeKeyId: settings.activeKeyId,
      publicKeyBase64: settings.publicKeyBase64,
      keyFingerprint: settings.keyFingerprint,
      rotatedAt: settings.rotatedAt,
      fourEyesEnabled: settings.fourEyesEnabled,
      fourEyesThresholdINR: settings.fourEyesThresholdINR,
      maxLtvPercent: settings.maxLtvPercent,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/settings/keys/rotate',
  requireAuth,
  requireRole('warehouse'),
  async (_req: AuthenticatedRequest, res, next) => {
    try {
      const nextPair = generateEd25519KeyPair();
      const nextKeyId = `KEY-WDRA-${new Date().getFullYear()}-${Math.floor(10 + Math.random() * 89)}`;
      const updated = await SystemSettings.findOneAndUpdate(
        { key: 'singleton' },
        {
          $set: {
            activeKeyId: nextKeyId,
            publicKeyBase64: nextPair.publicKeyBase64,
            privateKeyPem: nextPair.privateKeyPem,
            keyFingerprint: nextPair.keyFingerprint,
            rotatedAt: new Date(),
          },
        },
        { new: true },
      ).lean();

      res.json({
        activeKeyId: updated?.activeKeyId,
        publicKeyBase64: updated?.publicKeyBase64,
        keyFingerprint: updated?.keyFingerprint,
        rotatedAt: updated?.rotatedAt,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post('/settings/4eyes', requireAuth, async (req, res, next) => {
  try {
    const fourEyesEnabled = Boolean(req.body?.fourEyesEnabled);
    const fourEyesThresholdINR = Math.max(
      0,
      Number(req.body?.fourEyesThresholdINR ?? 2500000),
    );
    const updated = await SystemSettings.findOneAndUpdate(
      { key: 'singleton' },
      { $set: { fourEyesEnabled, fourEyesThresholdINR } },
      { new: true },
    ).lean();

    res.json({
      fourEyesEnabled: updated?.fourEyesEnabled,
      fourEyesThresholdINR: updated?.fourEyesThresholdINR,
    });
  } catch (err) {
    next(err);
  }
});

// ── Demo Reset ───────────────────────────────────────────────────────────────
router.post('/demo/reset', requireAuth, async (_req, res, next) => {
  try {
    const result = await seedDatabase();
    res.json({ status: 'RESET', ...result });
  } catch (err) {
    next(err);
  }
});

export default router;
