import { Router } from 'express';
import mongoose from 'mongoose';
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
  verifySignatureEd25519,
} from '../utils/crypto.js';

const router = Router();

router.get('/pledges', requireAuth, async (req, res, next) => {
  try {
    const status = String(req.query.status ?? '').trim();
    const lender = String(req.query.lender ?? '').trim();
    const receiptId = String(req.query.receiptId ?? '').trim();
    const sortBy = String(req.query.sortBy ?? 'createdAt');
    const order = String(req.query.order ?? 'desc') === 'asc' ? 1 : -1;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter: Record<string, unknown> = {};
    if (status && status !== 'all') filter.status = status;
    if (lender) filter.lenderOrgName = lender;
    if (receiptId && mongoose.Types.ObjectId.isValid(receiptId)) {
      filter.receiptId = new mongoose.Types.ObjectId(receiptId);
    }

    const sortField =
      sortBy === 'ltv' ? 'ltvPercent' : sortBy === 'amount' ? 'amountINR' : 'createdAt';

    const [pledges, total, receipts] = await Promise.all([
      Pledge.find(filter)
        .sort({ [sortField]: order })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Pledge.countDocuments(filter),
      WarehouseReceipt.find({}, { receiptNumber: 1, commodity: 1, declaredValueINR: 1, warehouseLocation: 1, quantityMT: 1 }).lean(),
    ]);

    const receiptMap = new Map(receipts.map((r) => [String(r._id), r]));
    const enriched = pledges.map((p) => ({
      ...p,
      receipt: receiptMap.get(String(p.receiptId)) ?? null,
    }));

    res.json({ pledges: enriched, total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.get('/pledges/:id', requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      sendError(res, 400, 'INVALID_PLEDGE_ID', 'Invalid pledge identifier.');
      return;
    }

    const pledge = await Pledge.findById(id).lean();
    if (!pledge) {
      sendError(res, 404, 'PLEDGE_NOT_FOUND', 'Pledge not found.');
      return;
    }

    const [receipt, events, settings] = await Promise.all([
      WarehouseReceipt.findById(pledge.receiptId).lean(),
      CustodyEvent.find({ receiptNumber: pledge.receiptNumber }).sort({ sequence: 1 }).lean(),
      SystemSettings.findOne({ key: 'singleton' }, { maxLtvPercent: 1, fourEyesEnabled: 1, fourEyesThresholdINR: 1 }).lean(),
    ]);

    res.json({ pledge, receipt, events, settings });
  } catch (err) {
    next(err);
  }
});

// THE MONEY ROUTE — enforces SHA-256 fingerprint check + MongoDB partial unique index
router.post(
  '/pledges',
  requireAuth,
  requireRole('lender'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const receiptRef = String(req.body?.receiptId ?? req.body?.receiptNumber ?? '').trim();
      const amountINR = Number(req.body?.amountINR);

      if (!receiptRef || !Number.isFinite(amountINR) || amountINR <= 0) {
        sendError(
          res,
          400,
          'VALIDATION_ERROR',
          'receiptId and a positive amountINR are required.',
        );
        return;
      }

      const receipt = await findReceiptByIdOrNumber(receiptRef);
      if (!receipt) {
        sendError(res, 404, 'RECEIPT_NOT_FOUND', 'Warehouse receipt not found.');
        return;
      }

      const settings = await SystemSettings.findOne({ key: 'singleton' }).lean();
      const maxLtvPercent = settings?.maxLtvPercent ?? 75;

      // Support optional submittedFields so demos/tests can simulate post-issuance tampering
      const submittedFields = (req.body?.submittedFields ?? {}) as {
        commodity?: string;
        quantityMT?: number;
        warehouseLocation?: string;
        declaredValueINR?: number;
      };

      const candidateCanonical = buildCanonicalReceipt({
        receiptNumber: receipt.receiptNumber,
        commodity: submittedFields.commodity ?? receipt.commodity,
        quantityMT:
          submittedFields.quantityMT !== undefined
            ? Number(submittedFields.quantityMT)
            : receipt.quantityMT,
        warehouseLocation: submittedFields.warehouseLocation ?? receipt.warehouseLocation,
        declaredValueINR:
          submittedFields.declaredValueINR !== undefined
            ? Number(submittedFields.declaredValueINR)
            : receipt.declaredValueINR,
        issuerName: receipt.issuerName,
        issuedAt: receipt.issuedAt,
      });

      const actualFingerprint = computeReceiptFingerprint(candidateCanonical);
      const signatureValid = verifySignatureEd25519(
        canonicalStringify(candidateCanonical),
        receipt.signature,
        receipt.publicKey,
      );

      if (actualFingerprint !== receipt.receiptFingerprint || !signatureValid) {
        const nowIso = new Date().toISOString();
        await Promise.all([
          FlagEvent.create({
            receiptId: receipt._id,
            receiptNumber: receipt.receiptNumber,
            type: 'RECEIPT_HASH_MISMATCH',
            actorName: req.user!.name,
            actorEmail: req.user!.email,
            lenderOrgName: req.user!.orgName,
            timestamp: nowIso,
            detail: {
              expected_fingerprint: receipt.receiptFingerprint,
              actual_fingerprint: actualFingerprint,
              signatureValid,
              submittedFields,
            },
          }),
          appendCustodyEvent({
            receiptId: receipt._id,
            receiptNumber: receipt.receiptNumber,
            eventType: 'TAMPER_DETECTED',
            actorName: req.user!.name,
            actorRole: req.user!.role,
            location: req.user!.orgName,
            timestamp: nowIso,
            payload: {
              code: 'RECEIPT_HASH_MISMATCH',
              expected_fingerprint: receipt.receiptFingerprint,
              actual_fingerprint: actualFingerprint,
            },
          }),
        ]);

        sendError(
          res,
          409,
          'RECEIPT_HASH_MISMATCH',
          'Receipt fingerprint does not match canonical bytes. Pledge blocked.',
          {
            expected_fingerprint: receipt.receiptFingerprint,
            actual_fingerprint: actualFingerprint,
            signatureValid,
          },
        );
        return;
      }

      // LTV Policy Gate
      const ltvPercent = Math.round((amountINR / receipt.declaredValueINR) * 100);
      if (ltvPercent > maxLtvPercent) {
        const nowIso = new Date().toISOString();
        await FlagEvent.create({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          type: 'LTV_POLICY_BREACH',
          actorName: req.user!.name,
          actorEmail: req.user!.email,
          lenderOrgName: req.user!.orgName,
          timestamp: nowIso,
          detail: {
            requestedAmountINR: amountINR,
            declaredValueINR: receipt.declaredValueINR,
            ltvPercent,
            maxLtvPercent,
          },
        });

        sendError(
          res,
          409,
          'LTV_POLICY_BREACH',
          `Requested LTV (${ltvPercent}%) exceeds maximum policy threshold (${maxLtvPercent}%).`,
          { ltvPercent, maxLtvPercent, declaredValueINR: receipt.declaredValueINR },
        );
        return;
      }

      // MongoDB Partial Unique Index Gate (E11000)
      const now = new Date();
      let createdPledge;
      try {
        const doc = await Pledge.create({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          receiptFingerprint: receipt.receiptFingerprint,
          makerUserId: req.user!.id,
          makerName: req.user!.name,
          lenderOrgName: req.user!.orgName,
          amountINR,
          ltvPercent,
          status: 'requested',
          pledgedAt: now,
        });
        createdPledge = doc.toObject();
      } catch (err: unknown) {
        if ((err as { code?: number })?.code === 11000) {
          const existing = await Pledge.findOne({
            receiptFingerprint: receipt.receiptFingerprint,
            status: { $in: [...IN_FLIGHT_PLEDGE_STATUSES] },
          }).lean();

          const nowIso = now.toISOString();
          await Promise.all([
            FlagEvent.create({
              receiptId: receipt._id,
              receiptNumber: receipt.receiptNumber,
              type: 'DOUBLE_PLEDGE_ATTEMPT',
              actorName: req.user!.name,
              actorEmail: req.user!.email,
              lenderOrgName: req.user!.orgName,
              timestamp: nowIso,
              detail: {
                enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
                attemptedAmountINR: amountINR,
                priorPledge: existing
                  ? {
                      lenderOrgName: existing.lenderOrgName,
                      pledged_at: existing.pledgedAt,
                      amount: existing.amountINR,
                      status: existing.status,
                    }
                  : null,
              },
            }),
            appendCustodyEvent({
              receiptId: receipt._id,
              receiptNumber: receipt.receiptNumber,
              eventType: 'DOUBLE_PLEDGE_BLOCKED',
              actorName: req.user!.name,
              actorRole: req.user!.role,
              location: req.user!.orgName,
              timestamp: nowIso,
              payload: {
                code: 'DOUBLE_PLEDGE_DETECTED',
                enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
                attemptedAmountINR: amountINR,
                priorLender: existing?.lenderOrgName ?? 'Existing Lender',
              },
            }),
          ]);

          sendError(
            res,
            409,
            'DOUBLE_PLEDGE_DETECTED',
            `Receipt ${receipt.receiptNumber} already has a ${existing?.status ?? 'active'} pledge held by ${existing?.lenderOrgName ?? 'another lender'}.`,
            {
              enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
              lenderOrgName: existing?.lenderOrgName ?? 'Unknown Lender',
              pledged_at: existing?.pledgedAt ?? null,
              amount: existing?.amountINR ?? null,
              existingStatus: existing?.status ?? null,
              existingPledgeId: existing ? String(existing._id) : null,
            },
          );
          return;
        }
        throw err;
      }

      await WarehouseReceipt.updateOne({ _id: receipt._id }, { $set: { status: 'in_flight' } });
      const event = await appendCustodyEvent({
        receiptId: receipt._id,
        receiptNumber: receipt.receiptNumber,
        eventType: 'PLEDGE_REQUESTED',
        actorName: req.user!.name,
        actorRole: req.user!.role,
        location: req.user!.orgName,
        timestamp: now.toISOString(),
        payload: {
          pledgeId: String(createdPledge._id),
          amountINR,
          ltvPercent,
          makerName: req.user!.name,
        },
      });

      res.status(201).json({ pledge: createdPledge, event });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/pledges/:id/transition',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        sendError(res, 400, 'INVALID_PLEDGE_ID', 'Invalid pledge identifier.');
        return;
      }

      const targetStatus = String(req.body?.targetStatus ?? '').trim().toLowerCase();
      const pledge = await Pledge.findById(id);
      if (!pledge) {
        sendError(res, 404, 'PLEDGE_NOT_FOUND', 'Pledge not found.');
        return;
      }

      const receipt = await WarehouseReceipt.findById(pledge.receiptId).lean();
      if (!receipt) {
        sendError(res, 404, 'RECEIPT_NOT_FOUND', 'Underlying receipt not found.');
        return;
      }

      const now = new Date();
      const nowIso = now.toISOString();

      if (pledge.status === 'requested' && targetStatus === 'custody_confirmed') {
        if (req.user!.role !== 'warehouse') {
          sendError(
            res,
            403,
            'FORBIDDEN_ROLE',
            'Only a warehouse user can confirm physical custody.',
          );
          return;
        }

        const checklist = (req.body?.checklist ?? {}) as {
          goodsPresent?: boolean;
          sealIntact?: boolean;
          quantityMatches?: boolean;
        };
        if (!checklist.goodsPresent || !checklist.sealIntact || !checklist.quantityMatches) {
          sendError(
            res,
            400,
            'CHECKLIST_INCOMPLETE',
            'All three custody checklist items must be confirmed.',
          );
          return;
        }

        pledge.status = 'custody_confirmed';
        pledge.custodyChecklist = {
          goodsPresent: true,
          sealIntact: true,
          quantityMatches: true,
          confirmedBy: req.user!.name,
          confirmedAt: now,
        };
        await pledge.save();

        const event = await appendCustodyEvent({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          eventType: 'CUSTODY_CONFIRMED',
          actorName: req.user!.name,
          actorRole: req.user!.role,
          location: receipt.warehouseLocation,
          timestamp: nowIso,
          payload: {
            pledgeId: String(pledge._id),
            goodsPresent: true,
            sealIntact: true,
            quantityMatches: true,
          },
        });

        res.json({ pledge: pledge.toObject(), event });
        return;
      }

      if (pledge.status === 'custody_confirmed' && targetStatus === 'verified') {
        if (req.user!.role !== 'lender') {
          sendError(res, 403, 'FORBIDDEN_ROLE', 'Only a lender checker can verify this pledge.');
          return;
        }
        if (req.user!.id === pledge.makerUserId) {
          sendError(
            res,
            403,
            'FOUR_EYES_VIOLATION',
            '4-eyes gate: checker must be a different lender user than the maker who requested the pledge.',
            { makerName: pledge.makerName, currentUser: req.user!.name },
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
        const recomputed = computeReceiptFingerprint(canonical);
        const sigValid = verifySignatureEd25519(
          canonicalStringify(canonical),
          receipt.signature,
          receipt.publicKey,
        );
        if (recomputed !== receipt.receiptFingerprint || !sigValid) {
          sendError(
            res,
            409,
            'RECEIPT_HASH_MISMATCH',
            'Cryptographic check failed during 4-eyes verification.',
            { expected_fingerprint: receipt.receiptFingerprint, actual_fingerprint: recomputed },
          );
          return;
        }

        const fourEyesId = `4E-${receipt.receiptNumber}-${Math.floor(100 + Math.random() * 900)}`;
        pledge.status = 'verified';
        pledge.checkerUserId = req.user!.id;
        pledge.checkerName = req.user!.name;
        pledge.fourEyesId = fourEyesId;
        await pledge.save();

        const event = await appendCustodyEvent({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          eventType: 'PLEDGE_VERIFIED',
          actorName: req.user!.name,
          actorRole: req.user!.role,
          location: req.user!.orgName,
          timestamp: nowIso,
          payload: {
            pledgeId: String(pledge._id),
            checkerName: req.user!.name,
            fourEyesId,
          },
        });

        res.json({ pledge: pledge.toObject(), event });
        return;
      }

      if (pledge.status === 'verified' && targetStatus === 'active') {
        if (req.user!.role !== 'lender') {
          sendError(res, 403, 'FORBIDDEN_ROLE', 'Only a lender can disburse and activate a pledge.');
          return;
        }

        const fourEyesId =
          pledge.fourEyesId ||
          `4E-${receipt.receiptNumber}-${Math.floor(100 + Math.random() * 900)}`;

        pledge.status = 'active';
        pledge.fourEyesId = fourEyesId;
        pledge.disbursedAt = now;
        pledge.pledgedAt = now;
        await pledge.save();

        await WarehouseReceipt.updateOne({ _id: receipt._id }, { $set: { status: 'pledged' } });

        await appendCustodyEvent({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          eventType: 'PLEDGE_DISBURSED',
          actorName: req.user!.name,
          actorRole: req.user!.role,
          location: req.user!.orgName,
          timestamp: nowIso,
          payload: { pledgeId: String(pledge._id), amountINR: pledge.amountINR, fourEyesId },
        });

        const event = await appendCustodyEvent({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          eventType: 'PLEDGE_ACTIVATED',
          actorName: req.user!.name,
          actorRole: req.user!.role,
          location: req.user!.orgName,
          timestamp: new Date(now.getTime() + 1000).toISOString(),
          payload: { pledgeId: String(pledge._id), status: 'active' },
        });

        res.json({ pledge: pledge.toObject(), event });
        return;
      }

      if (pledge.status === 'active' && targetStatus === 'defaulted') {
        if (req.user!.role !== 'lender') {
          sendError(res, 403, 'FORBIDDEN_ROLE', 'Only a lender can mark a pledge defaulted.');
          return;
        }

        pledge.status = 'defaulted';
        await pledge.save();
        await WarehouseReceipt.updateOne({ _id: receipt._id }, { $set: { status: 'released' } });

        const event = await appendCustodyEvent({
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          eventType: 'PLEDGE_DEFAULTED',
          actorName: req.user!.name,
          actorRole: req.user!.role,
          location: req.user!.orgName,
          timestamp: nowIso,
          payload: { pledgeId: String(pledge._id), status: 'defaulted' },
        });

        res.json({ pledge: pledge.toObject(), event });
        return;
      }

      sendError(
        res,
        400,
        'INVALID_TRANSITION',
        `Cannot transition pledge from '${pledge.status}' to '${targetStatus}'.`,
        { currentStatus: pledge.status, requestedStatus: targetStatus },
      );
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/pledges/:id/release',
  requireAuth,
  requireRole('lender'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        sendError(res, 400, 'INVALID_PLEDGE_ID', 'Invalid pledge identifier.');
        return;
      }

      const pledge = await Pledge.findById(id);
      if (!pledge) {
        sendError(res, 404, 'PLEDGE_NOT_FOUND', 'Pledge not found.');
        return;
      }
      if (pledge.status !== 'active') {
        sendError(
          res,
          409,
          'PLEDGE_NOT_ACTIVE',
          `Only an active pledge can be released (current state: ${pledge.status}).`,
        );
        return;
      }

      const now = new Date();
      pledge.status = 'released';
      pledge.releasedAt = now;
      await pledge.save();

      await WarehouseReceipt.updateOne(
        { _id: pledge.receiptId },
        { $set: { status: 'released' } },
      );

      const event = await appendCustodyEvent({
        receiptId: pledge.receiptId,
        receiptNumber: pledge.receiptNumber,
        eventType: 'PLEDGE_RELEASED',
        actorName: req.user!.name,
        actorRole: req.user!.role,
        location: req.user!.orgName,
        timestamp: now.toISOString(),
        payload: { pledgeId: String(pledge._id), releasedAt: now.toISOString() },
      });

      res.json({ pledge: pledge.toObject(), event });
    } catch (err) {
      next(err);
    }
  },
);

interface IncidentBriefRequestBody {
  code?: string;
  receiptNumber?: string;
  actorName?: string;
  existingPledge?: {
    lenderName?: string;
    lenderOrgName?: string;
    loanAmountINR?: number;
    amount?: number;
    pledgedAt?: string;
    pledged_at?: string;
  } | null;
  fieldDiff?: {
    expected_fingerprint?: string;
    actual_fingerprint?: string;
  } | null;
  detail?: Record<string, unknown>;
  timestamp?: string;
}

interface StructuredIncidentBrief {
  incidentCode: string;
  incidentType: string;
  actor: string;
  receiptId: string;
  summary: string;
  priorEncumbrance?: string;
  expectedHash?: string;
  submittedHash?: string;
  recommendedAction: string;
  timestampIST: string;
}

interface FeatherlessChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

function formatTimestampIST(iso?: string): string {
  const parsed = iso ? new Date(iso) : new Date();
  const d = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const formatted = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(d);
  return `${formatted} IST`;
}

function cleanPlainText(input: string): string {
  return input
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/```/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\s+\n/g, '\n')
    .trim();
}

function tryParseBriefJson(
  raw: string,
): Partial<Pick<StructuredIncidentBrief, 'incidentType' | 'summary' | 'recommendedAction'>> | null {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    return {
      incidentType:
        typeof parsed.incidentType === 'string' ? cleanPlainText(parsed.incidentType) : undefined,
      summary: typeof parsed.summary === 'string' ? cleanPlainText(parsed.summary) : undefined,
      recommendedAction:
        typeof parsed.recommendedAction === 'string'
          ? cleanPlainText(parsed.recommendedAction)
          : undefined,
    };
  } catch {
    return null;
  }
}

router.post('/receipts/incident-brief', async (req, res) => {
  const body = (req.body ?? {}) as IncidentBriefRequestBody;
  const code = String(body.code ?? 'DOUBLE_PLEDGE_DETECTED');
  const receiptNumber = String(body.receiptNumber ?? body.detail?.receiptNumber ?? 'WR-UNKNOWN');
  const actorName = String(body.actorName ?? 'Requesting Lender');
  const timestampIST = formatTimestampIST(body.timestamp);

  const priorLender =
    body.existingPledge?.lenderName ??
    body.existingPledge?.lenderOrgName ??
    (typeof body.detail?.lenderOrgName === 'string' ? body.detail.lenderOrgName : undefined);

  const priorAmountRaw =
    body.existingPledge?.loanAmountINR ??
    body.existingPledge?.amount ??
    (typeof body.detail?.amount === 'number' ? body.detail.amount : undefined);

  const expectedHash =
    typeof body.fieldDiff?.expected_fingerprint === 'string'
      ? body.fieldDiff.expected_fingerprint
      : typeof body.detail?.expected_fingerprint === 'string'
        ? body.detail.expected_fingerprint
        : undefined;

  const submittedHash =
    typeof body.fieldDiff?.actual_fingerprint === 'string'
      ? body.fieldDiff.actual_fingerprint
      : typeof body.detail?.actual_fingerprint === 'string'
        ? body.detail.actual_fingerprint
        : undefined;

  const isDoublePledge = code === 'DOUBLE_PLEDGE_DETECTED' || code === 'DOUBLE_PLEDGE_ATTEMPT';

  const priorEncumbrance = priorLender
    ? `${priorLender}${
        typeof priorAmountRaw === 'number' ? ` (₹${priorAmountRaw.toLocaleString('en-IN')})` : ''
      }`
    : undefined;

  const defaultSummary = isDoublePledge
    ? `Collateral pledge submission on e-NWR ${receiptNumber} by ${actorName} was rejected atomically at ${timestampIST} by the MongoDB E11000 partial unique index because an active lien is already encumbered${priorEncumbrance ? ` by ${priorEncumbrance}` : ''}.`
    : `Collateral pledge submission on e-NWR ${receiptNumber} by ${actorName} was blocked at ${timestampIST} because the recomputed SHA-256 payload digest diverged from the immutable warehouse genesis fingerprint.`;

  const defaultRecommendedAction =
    'Freeze the depository pledge workflow for WDRA compliance review and preserve the hash-linked CustodyEvent ledger as statutory audit evidence.';

  const baseStructured: StructuredIncidentBrief = {
    incidentCode: code,
    incidentType: isDoublePledge
      ? 'Attempted Double-Pledge (Blocked by MongoDB E11000 Partial Unique Index)'
      : 'Collateral Payload Tampering (Blocked by SHA-256 Digest Mismatch)',
    actor: actorName,
    receiptId: receiptNumber,
    summary: defaultSummary,
    ...(priorEncumbrance ? { priorEncumbrance } : {}),
    ...(expectedHash ? { expectedHash } : {}),
    ...(submittedHash ? { submittedHash } : {}),
    recommendedAction: defaultRecommendedAction,
    timestampIST,
  };

  const buildTextBrief = (s: StructuredIncidentBrief) =>
    [
      `Incident Code: ${s.incidentCode}`,
      `Incident Type: ${s.incidentType}`,
      `Actor: ${s.actor}`,
      `Receipt ID: ${s.receiptId}`,
      `Timestamp: ${s.timestampIST}`,
      `Summary: ${s.summary}`,
      ...(s.priorEncumbrance ? [`Prior Encumbrance: ${s.priorEncumbrance}`] : []),
      ...(s.expectedHash ? [`Expected Hash: ${s.expectedHash}`] : []),
      ...(s.submittedHash ? [`Submitted Hash: ${s.submittedHash}`] : []),
      `Recommended WDRA Action: ${s.recommendedAction}`,
    ].join('\n');

  if (!process.env.FEATHERLESS_API_KEY) {
    res.json({
      brief: buildTextBrief(baseStructured),
      structured: baseStructured,
      source: 'deterministic-fallback',
    });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch('https://api.featherless.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.FEATHERLESS_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.FEATHERLESS_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
        temperature: 0.2,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content:
              'You are a WDRA banking compliance officer. Return ONLY valid JSON with keys "incidentType" (short plain label), "summary" (2-3 complete sentences in plain text without Markdown symbols like ** or backticks, using INR ₹ formatting and exact timestamp provided), and "recommendedAction" (1-2 complete sentences). Never truncate.',
          },
          {
            role: 'user',
            content: `Generate a structured compliance brief for timestamp "${timestampIST}" from this blocked event: ${JSON.stringify(
              { ...body, timestampIST },
            )}`,
          },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Featherless HTTP ${response.status}`);
    }

    const data = (await response.json()) as FeatherlessChatResponse;
    const rawContent = data.choices?.[0]?.message?.content?.trim() ?? '';
    const parsedJson = tryParseBriefJson(rawContent);

    const structured: StructuredIncidentBrief = parsedJson
      ? {
          ...baseStructured,
          incidentType: parsedJson.incidentType || baseStructured.incidentType,
          summary: parsedJson.summary || baseStructured.summary,
          recommendedAction: parsedJson.recommendedAction || baseStructured.recommendedAction,
        }
      : {
          ...baseStructured,
          summary: rawContent ? cleanPlainText(rawContent) : baseStructured.summary,
        };

    res.json({
      brief: buildTextBrief(structured),
      structured,
      source: 'featherless-ai',
    });
  } catch {
    clearTimeout(timeout);
    res.json({
      brief: buildTextBrief(baseStructured),
      structured: baseStructured,
      source: 'deterministic-fallback',
    });
  }
});

export default router;
