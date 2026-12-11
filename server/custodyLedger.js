import { CustodyEvent } from '../models/CustodyEvent.js';
import { WarehouseReceipt } from '../models/WarehouseReceipt.js';
import { GENESIS_PREVIOUS_HASH, computeEventHash } from '../utils/hashUtils.js';

const MAX_APPEND_ATTEMPTS = 5;

/**
 * Appends one hash-linked block to a receipt's custody chain and advances
 * currentHeadHash. payloadSnapshot must be JSON-safe (ISO strings, no Date objects).
 * Retries on a duplicate-sequence race (unique index) so the chain never forks.
 */
export async function appendCustodyEvent({ receiptNumber, eventType, actorName, payloadSnapshot }) {
  for (let attempt = 0; attempt < MAX_APPEND_ATTEMPTS; attempt += 1) {
    const last = await CustodyEvent.findOne({ receiptNumber }).sort({ sequence: -1 }).lean();
    const sequence = last ? last.sequence + 1 : 0;
    const previousHash = last ? last.eventHash : GENESIS_PREVIOUS_HASH;
    const eventHash = computeEventHash({ previousHash, sequence, eventType, payloadSnapshot });

    try {
      const event = await CustodyEvent.create({
        receiptNumber,
        sequence,
        eventType,
        actorName,
        payloadSnapshot,
        previousHash,
        eventHash,
      });
      await WarehouseReceipt.updateOne({ receiptNumber }, { $set: { currentHeadHash: eventHash } });
      return event.toObject();
    } catch (err) {
      if (err?.code !== 11000) throw err; // only retry sequence collisions
    }
  }
  throw new Error(`Could not append custody event for ${receiptNumber}: sequence contention`);
}
