import { Router } from 'express';
import { CustodyEvent } from '../models/CustodyEvent.js';
import { WarehouseReceipt } from '../models/WarehouseReceipt.js';
import { appendCustodyEvent } from '../services/custodyLedger.js';
import { seedDatabase } from '../seed.js';
import {
  canonicalStringify,
  computeGenesisHash,
  sha256Hex,
  verifyCustodyChain,
} from '../utils/hashUtils.js';

const router = Router();

// Express 4 does not catch rejected promises; forward them to the error middleware.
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
  const missing = ['receiptNumber', 'warehouseId', 'commodity', 'quantityMT', 'lenderId', 'lenderName']
    .filter((k) => body?.[k] === undefined || body[k] === null || String(body[k]).trim() === '');
  if (missing.length) return `Missing required fields: ${missing.join(', ')}`;
  if (!Number.isFinite(Number(body.quantityMT))) return 'quantityMT must be a finite number';
  const loan = Number(body.loanAmountINR);
  if (!Number.isFinite(loan) || loan <= 0) return 'loanAmountINR must be a positive number';
  return null;
}

// ── GET /api/receipts ────────────────────────────────────────────────────────
router.get(
  '/receipts',
  asyncHandler(async (_req, res) => {
    const [receipts, blockedDoublePledges, tamperAttempts] = await Promise.all([
      WarehouseReceipt.find().sort({ receiptNumber: 1 }).lean(),
      CustodyEvent.countDocuments({ eventType: 'DOUBLE_PLEDGE_BLOCKED' }),
      CustodyEvent.countDocuments({ eventType: 'TAMPER_DETECTED' }),
    ]);
    const pledged = receipts.filter((r) => r.status === 'PLEDGED');
    res.json({
      receipts,
      kpis: {
        totalLockedINR: pledged.reduce((sum, r) => sum + r.valuationINR, 0),
        blockedDoublePledges,
        tamperAttempts,
        pledgedCount: pledged.length,
        availableCount: receipts.filter((r) => r.status === 'AVAILABLE').length,
      },
    });
  }),
);

// ── POST /api/receipts/pledge ────────────────────────────────────────────────
router.post(
  '/receipts/pledge',
  asyncHandler(async (req, res) => {
    const invalid = validatePledgeBody(req.body);
    if (invalid) return res.status(400).json({ error: 'INVALID_REQUEST', message: invalid });

    const submitted = normaliseCollateral(req.body);
    const lenderId = String(req.body.lenderId).trim();
    const lenderName = String(req.body.lenderName).trim();
    const loanAmountINR = Number(req.body.loanAmountINR);

    const receipt = await WarehouseReceipt.findOne({ receiptNumber: submitted.receiptNumber }).lean();
    if (!receipt) {
      return res.status(404).json({ error: 'RECEIPT_NOT_FOUND', receiptNumber: submitted.receiptNumber });
    }

    // 1. Integrity gate — recompute genesis hash from submitted fields.
    const submittedHash = computeGenesisHash(submitted);
    if (submittedHash !== receipt.genesisHash) {
      const fieldDiffs = COLLATERAL_FIELDS.filter((f) => receipt[f] !== submitted[f]).map((f) => ({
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
          submittedHash,
          fieldDiffs,
        },
      });
      return res.status(422).json({
        error: 'INTEGRITY_HASH_MISMATCH',
        message: 'Submitted collateral fields do not reproduce the receipt genesis hash.',
        expectedHash: receipt.genesisHash,
        submittedHash,
        fieldDiffs,
        event,
      });
    }

    // 2. Uniqueness gate — already encumbered?
    const blockAsDoublePledge = async (activePledge) => {
      const event = await appendCustodyEvent({
        receiptNumber: receipt.receiptNumber,
        eventType: 'DOUBLE_PLEDGE_BLOCKED',
        actorName: lenderName,
        payloadSnapshot: {
          attemptedBy: { lenderId, lenderName, loanAmountINR },
          activePledge: {
            lenderId: activePledge.lenderId,
            lenderName: activePledge.lenderName,
            loanAmountINR: activePledge.loanAmountINR,
            pledgedAt: new Date(activePledge.pledgedAt).toISOString(),
            lienCertificateHash: activePledge.lienCertificateHash,
          },
        },
      });
      return res.status(409).json({
        error: 'DOUBLE_PLEDGE_DETECTED',
        message: `${receipt.receiptNumber} is already pledged to ${activePledge.lenderName}.`,
        activePledge,
        event,
      });
    };

    if (receipt.status === 'PLEDGED') return blockAsDoublePledge(receipt.activePledge);

    // 3. Atomic lock — only one writer can flip AVAILABLE -> PLEDGED.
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
    const activePledge = { lenderId, lenderName, loanAmountINR, pledgedAt, lienCertificateHash };

    const locked = await WarehouseReceipt.findOneAndUpdate(
      { receiptNumber: receipt.receiptNumber, status: 'AVAILABLE' },
      { $set: { status: 'PLEDGED', activePledge } },
      { new: true },
    ).lean();

    if (!locked) {
      // Lost a race or receipt is DISPUTED/RELEASED: re-read to decide the response.
      const current = await WarehouseReceipt.findOne({ receiptNumber: receipt.receiptNumber }).lean();
      if (current?.status === 'PLEDGED') return blockAsDoublePledge(current.activePledge);
      return res.status(409).json({
        error: 'RECEIPT_NOT_AVAILABLE',
        message: `${receipt.receiptNumber} is ${current?.status ?? 'unavailable'} and cannot be pledged.`,
        status: current?.status ?? null,
      });
    }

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

    const finalReceipt = await WarehouseReceipt.findOne({ receiptNumber: receipt.receiptNumber }).lean();
    return res.status(200).json({
      status: 'PLEDGE_APPROVED',
      receipt: finalReceipt,
      lienCertificate: {
        receiptNumber: receipt.receiptNumber,
        genesisHash: receipt.genesisHash,
        lenderId,
        lenderName,
        loanAmountINR,
        pledgedAt: pledgedAt.toISOString(),
        lienCertificateHash,
      },
      event,
    });
  }),
);

// ── GET /api/receipts/:receiptNumber/audit ───────────────────────────────────
router.get(
  '/receipts/:receiptNumber/audit',
  asyncHandler(async (req, res) => {
    const { receiptNumber } = req.params;
    const [receipt, events] = await Promise.all([
      WarehouseReceipt.findOne({ receiptNumber }).lean(),
      CustodyEvent.find({ receiptNumber }).sort({ sequence: 1 }).lean(),
    ]);
    if (!receipt) return res.status(404).json({ error: 'RECEIPT_NOT_FOUND', receiptNumber });

    const chainVerification = verifyCustodyChain(events);
    const head = events.at(-1);
    res.json({
      receipt,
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
    res.json({ status: 'RESET', receipts });
  }),
);

export default router;
