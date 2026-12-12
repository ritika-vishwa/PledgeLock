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
import { appendCustodyEvent, findReceiptByIdOrNumber } from '../services/custodyLedger.js';
import {
  buildCanonicalReceipt,
  canonicalStringify,
  computeReceiptFingerprint,
  signPayloadEd25519,
  verifyCustodyChain,
  verifySignatureEd25519,
} from '../utils/crypto.js';

const router = Router();

router.get('/receipts', requireAuth, async (req, res, next) => {
  try {
    const status = String(req.query.status ?? '').trim();
    const search = String(req.query.search ?? '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const filter: Record<string, unknown> = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { receiptNumber: regex },
        { commodity: regex },
        { warehouseLocation: regex },
        { receiptFingerprint: regex },
      ];
    }

    const [receipts, total, allReceipts, inFlightPledges, flagCount] = await Promise.all([
      WarehouseReceipt.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      WarehouseReceipt.countDocuments(filter),
      WarehouseReceipt.find({}, { status: 1, declaredValueINR: 1 }).lean(),
      Pledge.find({ status: { $in: [...IN_FLIGHT_PLEDGE_STATUSES] } }).lean(),
      FlagEvent.countDocuments(),
    ]);

    const pledgeByReceipt = new Map(inFlightPledges.map((p) => [p.receiptNumber, p]));
    const enriched = receipts.map((r) => ({
      ...r,
      activePledge: pledgeByReceipt.get(r.receiptNumber) ?? null,
    }));

    const activePledgesOnly = inFlightPledges.filter((p) => p.status === 'active');

    res.json({
      receipts: enriched,
      total,
      page,
      limit,
      kpis: {
        totalReceipts: allReceipts.length,
        activePledges: activePledgesOnly.length,
        totalCollateralValueINR: activePledgesOnly.reduce((s, p) => s + p.amountINR, 0),
        flagCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/receipts',
  requireAuth,
  requireRole('warehouse'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const receiptNumber = String(req.body?.receiptNumber ?? '').trim().toUpperCase();
      const commodity = String(req.body?.commodity ?? '').trim();
      const warehouseLocation = String(req.body?.warehouseLocation ?? '').trim();
      const quantityMT = Number(req.body?.quantityMT);
      const declaredValueINR = Number(req.body?.declaredValueINR);

      if (
        !receiptNumber ||
        !commodity ||
        !warehouseLocation ||
        !Number.isFinite(quantityMT) ||
        quantityMT <= 0 ||
        !Number.isFinite(declaredValueINR) ||
        declaredValueINR <= 0
      ) {
        sendError(
          res,
          400,
          'VALIDATION_ERROR',
          'Provide valid receiptNumber, commodity, warehouseLocation, quantityMT (> 0), and declaredValueINR (> 0).',
        );
        return;
      }

      const settings = await SystemSettings.findOne({ key: 'singleton' }).lean();
      if (!settings) {
        sendError(res, 500, 'MISSING_SIGNING_KEY', 'Warehouse ed25519 signing key is not initialized.');
        return;
      }

      const issuedAt = new Date().toISOString();
      const issuerName = req.user?.orgName || 'WDRA Central Warehousing Corp';
      const canonical = buildCanonicalReceipt({
        receiptNumber,
        commodity,
        quantityMT,
        warehouseLocation,
        declaredValueINR,
        issuerName,
        issuedAt,
      });

      const receiptFingerprint = computeReceiptFingerprint(canonical);
      const signature = signPayloadEd25519(
        canonicalStringify(canonical),
        settings.privateKeyPem,
      );

      let created;
      try {
        created = await WarehouseReceipt.create({
          ...canonical,
          receiptFingerprint,
          signature,
          publicKey: settings.publicKeyBase64,
          currentHeadHash: receiptFingerprint,
          status: 'available',
        });
      } catch (err: unknown) {
        if ((err as { code?: number })?.code === 11000) {
          sendError(
            res,
            409,
            'DUPLICATE_RECEIPT',
            `Warehouse receipt ${receiptNumber} already exists.`,
            { receiptNumber },
          );
          return;
        }
        throw err;
      }

      await appendCustodyEvent({
        receiptId: created._id,
        receiptNumber: created.receiptNumber,
        eventType: 'MINTED',
        actorName: req.user!.name,
        actorRole: req.user!.role,
        location: created.warehouseLocation,
        timestamp: issuedAt,
        payload: {
          receiptNumber: created.receiptNumber,
          commodity: created.commodity,
          quantityMT: created.quantityMT,
          declaredValueINR: created.declaredValueINR,
          receiptFingerprint,
        },
      });

      const fresh = await WarehouseReceipt.findById(created._id).lean();
      res.status(201).json({
        receipt: fresh,
        fingerprint: receiptFingerprint,
        signature,
        publicKey: settings.publicKeyBase64,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.get('/receipts/:id', requireAuth, async (req, res, next) => {
  try {
    const receipt = await findReceiptByIdOrNumber(String(req.params.id));
    if (!receipt) {
      sendError(res, 404, 'RECEIPT_NOT_FOUND', 'Warehouse receipt not found.');
      return;
    }

    const [pledges, events, flags] = await Promise.all([
      Pledge.find({ receiptId: receipt._id }).sort({ createdAt: -1 }).lean(),
      CustodyEvent.find({ receiptNumber: receipt.receiptNumber }).sort({ sequence: 1 }).lean(),
      FlagEvent.find({ receiptNumber: receipt.receiptNumber }).sort({ timestamp: -1 }).lean(),
    ]);

    const activePledge =
      pledges.find((p) =>
        (IN_FLIGHT_PLEDGE_STATUSES as readonly string[]).includes(p.status),
      ) ?? null;

    const canonical = buildCanonicalReceipt({
      receiptNumber: receipt.receiptNumber,
      commodity: receipt.commodity,
      quantityMT: receipt.quantityMT,
      warehouseLocation: receipt.warehouseLocation,
      declaredValueINR: receipt.declaredValueINR,
      issuerName: receipt.issuerName,
      issuedAt: receipt.issuedAt,
    });
    const recomputedFingerprint = computeReceiptFingerprint(canonical);
    const fingerprintValid = recomputedFingerprint === receipt.receiptFingerprint;
    const signatureValid = verifySignatureEd25519(
      canonicalStringify(canonical),
      receipt.signature,
      receipt.publicKey,
    );
    const chainVerification = verifyCustodyChain(
      events.map((e) => ({
        sequence: e.sequence,
        prevHash: e.prevHash,
        eventType: e.eventType,
        actorName: e.actorName,
        timestamp: e.timestamp,
        payload: (e.payload ?? {}) as Record<string, unknown>,
        hash: e.hash,
      })),
    );

    res.json({
      receipt: { ...receipt, activePledge },
      pledges,
      events,
      flags,
      verification: {
        fingerprintValid,
        signatureValid,
        chainVerification,
        expectedFingerprint: receipt.receiptFingerprint,
        actualFingerprint: recomputedFingerprint,
        canonicalPayload: canonical,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/receipts/:id/timeline', requireAuth, async (req, res, next) => {
  try {
    const receipt = await findReceiptByIdOrNumber(String(req.params.id));
    if (!receipt) {
      sendError(res, 404, 'RECEIPT_NOT_FOUND', 'Warehouse receipt not found.');
      return;
    }

    const [events, pledges, flags] = await Promise.all([
      CustodyEvent.find({ receiptNumber: receipt.receiptNumber }).sort({ sequence: 1 }).lean(),
      Pledge.find({ receiptId: receipt._id }).sort({ createdAt: -1 }).lean(),
      FlagEvent.find({ receiptNumber: receipt.receiptNumber }).sort({ timestamp: -1 }).lean(),
    ]);

    res.json({ receipt, events, pledges, flags });
  } catch (err) {
    next(err);
  }
});

router.get('/receipts/:id/verify', requireAuth, async (req, res, next) => {
  try {
    const receipt = await findReceiptByIdOrNumber(String(req.params.id));
    if (!receipt) {
      sendError(res, 404, 'RECEIPT_NOT_FOUND', 'Warehouse receipt not found.');
      return;
    }

    const events = await CustodyEvent.find({ receiptNumber: receipt.receiptNumber })
      .sort({ sequence: 1 })
      .lean();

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
    const fingerprintValid = actualFingerprint === receipt.receiptFingerprint;
    const signatureValid = verifySignatureEd25519(
      canonicalStringify(canonical),
      receipt.signature,
      receipt.publicKey,
    );
    const chainVerification = verifyCustodyChain(
      events.map((e) => ({
        sequence: e.sequence,
        prevHash: e.prevHash,
        eventType: e.eventType,
        actorName: e.actorName,
        timestamp: e.timestamp,
        payload: (e.payload ?? {}) as Record<string, unknown>,
        hash: e.hash,
      })),
    );
    const head = events.at(-1);

    res.json({
      receiptNumber: receipt.receiptNumber,
      fingerprintValid,
      signatureValid,
      chainVerification,
      headHashMatches: Boolean(head) && head?.hash === receipt.currentHeadHash,
      expectedFingerprint: receipt.receiptFingerprint,
      actualFingerprint,
      publicKey: receipt.publicKey,
      signature: receipt.signature,
      canonicalPayload: canonical,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
