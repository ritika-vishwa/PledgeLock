import mongoose from 'mongoose';
import { CustodyEvent } from '../models/CustodyEvent.js';
import { WarehouseReceipt, type WarehouseReceiptDoc } from '../models/WarehouseReceipt.js';
import { computeEventHash, GENESIS_PREVIOUS_HASH } from '../utils/crypto.js';

const MAX_APPEND_ATTEMPTS = 5;

export interface AppendCustodyInput {
  receiptId: mongoose.Types.ObjectId;
  receiptNumber: string;
  eventType:
    | 'MINTED'
    | 'PLEDGE_REQUESTED'
    | 'CUSTODY_CONFIRMED'
    | 'PLEDGE_VERIFIED'
    | 'PLEDGE_DISBURSED'
    | 'PLEDGE_ACTIVATED'
    | 'PLEDGE_RELEASED'
    | 'PLEDGE_DEFAULTED'
    | 'DOUBLE_PLEDGE_BLOCKED'
    | 'TAMPER_DETECTED';
  actorName: string;
  actorRole: string;
  location: string;
  payload: Record<string, unknown>;
  timestamp?: string;
}

export async function appendCustodyEvent(input: AppendCustodyInput) {
  const timestamp = input.timestamp ?? new Date().toISOString();

  for (let attempt = 0; attempt < MAX_APPEND_ATTEMPTS; attempt += 1) {
    const last = await CustodyEvent.findOne({ receiptNumber: input.receiptNumber })
      .sort({ sequence: -1 })
      .lean();

    const sequence = last ? last.sequence + 1 : 0;
    const prevHash = last ? last.hash : GENESIS_PREVIOUS_HASH;
    const hash = computeEventHash({
      sequence,
      prevHash,
      eventType: input.eventType,
      actorName: input.actorName,
      timestamp,
      payload: input.payload,
    });

    try {
      const doc = await CustodyEvent.create({
        receiptId: input.receiptId,
        receiptNumber: input.receiptNumber,
        sequence,
        eventType: input.eventType,
        actorName: input.actorName,
        actorRole: input.actorRole,
        location: input.location,
        payload: input.payload,
        prevHash,
        hash,
        timestamp,
      });

      await WarehouseReceipt.updateOne(
        { _id: input.receiptId },
        { $set: { currentHeadHash: hash } },
      );

      return doc.toObject();
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code !== 11000) throw err;
    }
  }

  throw new Error(
    `Could not append custody event for ${input.receiptNumber}: sequence contention`,
  );
}

export async function findReceiptByIdOrNumber(
  idOrNumber: string,
): Promise<WarehouseReceiptDoc | null> {
  const trimmed = idOrNumber.trim();
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    const byId = await WarehouseReceipt.findById(trimmed).lean();
    if (byId) return byId as unknown as WarehouseReceiptDoc;
  }
  const byNumber = await WarehouseReceipt.findOne({ receiptNumber: trimmed }).lean();
  return byNumber as unknown as WarehouseReceiptDoc | null;
}
