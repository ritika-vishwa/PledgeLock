import { Router } from 'express';
import { CustodyEvent } from '../models/CustodyEvent.js';
import { Pledge } from '../models/Pledge.js';
import { WarehouseReceipt } from '../models/WarehouseReceipt.js';
import { seedDatabase } from '../seed.js';
import { appendCustodyEvent } from '../services/custodyLedger.js';
import {
  canonicalStringify,
  computeGenesisHash,
  sha256Hex,
  verifyCustodyChain,
} from '../utils/hashUtils.js';

const router = Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const COLLATERAL_FIELDS = ['warehouseId', 'commodity', 'quantityMT'];

function normaliseCollateral({ receiptNumber, warehouseId, commodity, quantityMT }) {
  return {
    receiptNumber: String(receiptNumber).trim(),
    warehouseId: String(warehouseId).trim(),
    commodity: String(commodity).trim(),
    quantityMT: Number(quantityMT),
  };
}

function validatePledgeBody(body) {
  const required = ['receiptNumber', 'warehouseId', 'commodity', 'quantityMT', 'lenderId', 'lenderName', 'loanAmountINR'];
  const missing = required.filter(
    (k) => body?.[k] === undefined || body[k] === null || String(body[k]).trim() === '',
  );
  if (missing.length) return `Missing required fields: ${missing.join(', ')}`;
  if (!Number.isFinite(Number(body.quantityMT)) || Number(body.quantityMT) <= 0) {
    return 'quantityMT must be a positive number';
  }
  const loan = Number(body.loanAmountINR);
  if (!Number.isFinite(loan) || loan <= 0) return 'loanAmountINR must be a positive number';
  return null;
}

// ── GET /api/receipts ────────────────────────────────────────────────────────
router.get(
  '/receipts',
  asyncHandler(async (_req, res) => {
    const [receipts, activePledges, doublePledgesBlocked, tamperAttemptsPrevented] =
      await Promise.all([
        WarehouseReceipt.find().sort({ receiptNumber: 1 }).lean(),
        Pledge.find({ status: 'ACTIVE' }).lean(),
        CustodyEvent.countDocuments({ eventType: 'DOUBLE_PLEDGE_BLOCKED' }),
        CustodyEvent.countDocuments({ eventType: 'TAMPER_DETECTED' }),
      ]);

    const pledgeByReceipt = new Map(activePledges.map((p) => [p.receiptNumber, p]));
    const enrichedReceipts = receipts.map((r) => ({
      ...r,
      activePledge: pledgeByReceipt.get(r.receiptNumber) ?? null,
    }));

    const pledgedReceipts = enrichedReceipts.filter(
      (r) => r.status === 'PLEDGED' || Boolean(r.activePledge),
    );

    res.json({
      receipts: enrichedReceipts,
      kpis: {
        totalCollateralLockedINR: pledgedReceipts.reduce((sum, r) => sum + r.valuationINR, 0),
        activeLiens: activePledges.length,
        doublePledgesBlocked,
        tamperAttemptsPrevented,
      },
    });
  }),
);

// ── POST /api/receipts/pledge ────────────────────────────────────────────────
router.post(
  '/receipts/pledge',
  asyncHandler(async (req, res) => {
    const invalid = validatePledgeBody(req.body);
    if (invalid) return res.status(400).json({ code: 'INVALID_REQUEST', message: invalid });

    const submitted = normaliseCollateral(req.body);
    const lenderId = String(req.body.lenderId).trim();
    const lenderName = String(req.body.lenderName).trim();
    const loanAmountINR = Number(req.body.loanAmountINR);

    const receipt = await WarehouseReceipt.findOne({ receiptNumber: submitted.receiptNumber }).lean();
    if (!receipt) {
      return res.status(404).json({
        code: 'RECEIPT_NOT_FOUND',
        message: `Warehouse receipt ${submitted.receiptNumber} was not found.`,
        receiptNumber: submitted.receiptNumber,
      });
    }

    // Vector 1 — Tamper Check (422): Recompute canonical genesis hash
    const computedHash = computeGenesisHash(submitted);
    if (computedHash !== receipt.genesisHash) {
      const fieldDiff = COLLATERAL_FIELDS.filter((f) => receipt[f] !== submitted[f]).map((f) => ({
        field: f,
        expected: receipt[f],
        submitted: submitted[f],
      }));

      const event = await appendCustodyEvent({
        receiptNumber: receipt.receiptNumber,
        eventType: 'TAMPER_DETECTED',
        actorName: lenderName,
        payloadSnapshot: {
          lenderId,
          lenderName,
          expectedHash: receipt.genesisHash,
          computedHash,
          fieldDiff,
        },
      });

      return res.status(422).json({
        code: 'INTEGRITY_HASH_MISMATCH',
        message: 'Submitted collateral fields do not reproduce the receipt genesis hash.',
        expectedHash: receipt.genesisHash,
        computedHash,
        fieldDiff,
        event,
      });
    }

    // Vector 2 — Double-Pledge Check (409 via MongoDB Partial Unique Index E11000)
    const pledgedAt = new Date();
    const lienCertificateHash = sha256Hex(
      canonicalStringify({
        genesisHash: receipt.genesisHash,
        lenderId,
        loanAmountINR,
        pledgedAt: pledgedAt.toISOString(),
        receiptNumber: receipt.receiptNumber,
      }),
    );

    let createdPledge;
    try {
      const pledgeDoc = await Pledge.create({
        receiptNumber: receipt.receiptNumber,
        lenderId,
        lenderName,
        loanAmountINR,
        lienCertificateHash,
        status: 'ACTIVE',
        pledgedAt,
      });
      createdPledge = pledgeDoc.toObject();
    } catch (err) {
      if (err?.code === 11000) {
        const existingPledge = await Pledge.findOne({
          receiptNumber: receipt.receiptNumber,
          status: 'ACTIVE',
        }).lean();

        const event = await appendCustodyEvent({
          receiptNumber: receipt.receiptNumber,
          eventType: 'DOUBLE_PLEDGE_BLOCKED',
          actorName: lenderName,
          payloadSnapshot: {
            attemptedBy: { lenderId, lenderName, loanAmountINR },
            enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
            existingPledge: existingPledge
              ? {
                  lenderId: existingPledge.lenderId,
                  lenderName: existingPledge.lenderName,
                  loanAmountINR: existingPledge.loanAmountINR,
                  pledgedAt: new Date(existingPledge.pledgedAt).toISOString(),
                  lienCertificateHash: existingPledge.lienCertificateHash,
                }
              : null,
          },
        });

        return res.status(409).json({
          code: 'DOUBLE_PLEDGE_DETECTED',
          enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
          message: `${receipt.receiptNumber} already has an ACTIVE pledge held by ${existingPledge?.lenderName ?? 'another lender'}.`,
          existingPledge,
          event,
        });
      }
      throw err;
    }

    // Success (200) — Append custody event and mark receipt PLEDGED
    const event = await appendCustodyEvent({
      receiptNumber: receipt.receiptNumber,
      eventType: 'PLEDGE_APPROVED',
      actorName: lenderName,
      payloadSnapshot: {
        lenderId,
        lenderName,
        loanAmountINR,
        pledgedAt: pledgedAt.toISOString(),
        lienCertificateHash,
        genesisHash: receipt.genesisHash,
      },
    });

    const updatedReceipt = await WarehouseReceipt.findOneAndUpdate(
      { receiptNumber: receipt.receiptNumber },
      { $set: { status: 'PLEDGED' } },
      { new: true },
    ).lean();

    const lienCertificate = {
      receiptNumber: receipt.receiptNumber,
      genesisHash: receipt.genesisHash,
      lenderId,
      lenderName,
      loanAmountINR,
      pledgedAt: pledgedAt.toISOString(),
      lienCertificateHash,
    };

    return res.status(200).json({
      status: 'PLEDGE_APPROVED',
      receipt: { ...updatedReceipt, activePledge: createdPledge },
      pledge: createdPledge,
      lienCertificate,
      event,
    });
  }),
);

// ── POST /api/receipts/:receiptNumber/release ────────────────────────────────
router.post(
  '/receipts/:receiptNumber/release',
  asyncHandler(async (req, res) => {
    const { receiptNumber } = req.params;
    const receipt = await WarehouseReceipt.findOne({ receiptNumber }).lean();
    if (!receipt) {
      return res.status(404).json({
        code: 'RECEIPT_NOT_FOUND',
        message: `Warehouse receipt ${receiptNumber} was not found.`,
        receiptNumber,
      });
    }

    const releasedAt = new Date();
    const releasedPledge = await Pledge.findOneAndUpdate(
      { receiptNumber, status: 'ACTIVE' },
      { $set: { status: 'RELEASED', releasedAt } },
      { new: true },
    ).lean();

    if (!releasedPledge) {
      return res.status(409).json({
        code: 'NO_ACTIVE_PLEDGE',
        message: `No ACTIVE pledge exists for ${receiptNumber}.`,
      });
    }

    const actorName = String(req.body?.actorName || releasedPledge.lenderName).trim();
    const event = await appendCustodyEvent({
      receiptNumber,
      eventType: 'PLEDGE_RELEASED',
      actorName,
      payloadSnapshot: {
        pledgeId: String(releasedPledge._id),
        lenderId: releasedPledge.lenderId,
        lenderName: releasedPledge.lenderName,
        loanAmountINR: releasedPledge.loanAmountINR,
        releasedAt: releasedAt.toISOString(),
        lienCertificateHash: releasedPledge.lienCertificateHash,
      },
    });

    const updatedReceipt = await WarehouseReceipt.findOneAndUpdate(
      { receiptNumber },
      { $set: { status: 'AVAILABLE' } },
      { new: true },
    ).lean();

    return res.status(200).json({
      status: 'PLEDGE_RELEASED',
      receipt: { ...updatedReceipt, activePledge: null },
      releasedPledge,
      event,
    });
  }),
);

// ── GET /api/receipts/:receiptNumber/audit ───────────────────────────────────
router.get(
  '/receipts/:receiptNumber/audit',
  asyncHandler(async (req, res) => {
    const { receiptNumber } = req.params;
    const [receipt, pledges, events] = await Promise.all([
      WarehouseReceipt.findOne({ receiptNumber }).lean(),
      Pledge.find({ receiptNumber }).sort({ pledgedAt: -1 }).lean(),
      CustodyEvent.find({ receiptNumber }).sort({ sequence: 1 }).lean(),
    ]);

    if (!receipt) {
      return res.status(404).json({
        code: 'RECEIPT_NOT_FOUND',
        message: `Warehouse receipt ${receiptNumber} was not found.`,
        receiptNumber,
      });
    }

    const activePledge = pledges.find((p) => p.status === 'ACTIVE') ?? null;
    const chainVerification = verifyCustodyChain(events);
    const head = events.at(-1);

    res.json({
      receipt: { ...receipt, activePledge },
      pledges,
      events,
      chainVerification,
      headHashMatches: Boolean(head) && head.eventHash === receipt.currentHeadHash,
    });
  }),
);

// ── POST /api/demo/reset ─────────────────────────────────────────────────────
router.post(
  '/demo/reset',
  asyncHandler(async (_req, res) => {
    const { receipts } = await seedDatabase();
    res.status(200).json({ status: 'RESET', receipts });
  }),
);

export default router;
