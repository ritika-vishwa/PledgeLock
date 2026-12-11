import { createHash } from 'node:crypto';

/** previousHash used by the sequence-0 (MINTED) block of every custody chain. */
export const GENESIS_PREVIOUS_HASH = '0'.repeat(64);

export function sha256Hex(input) {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Deterministic JSON: object keys sorted recursively, so hashes never depend on
 * insertion order (Mongo Mixed round-trips, lean() vs. documents, etc.).
 */
export function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (typeof value.toJSON === 'function') return canonicalStringify(value.toJSON());
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalStringify(v) ?? 'null').join(',')}]`;
  }
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`).join(',')}}`;
}

/**
 * CRITICAL INVARIANT — must stay byte-identical to client/src/utils/browserHash.ts.
 * Keys are written in alphabetical order: commodity, quantityMT, receiptNumber, warehouseId.
 */
export function computeGenesisHash({ receiptNumber, warehouseId, commodity, quantityMT }) {
  const payload = JSON.stringify({
    commodity: String(commodity).trim(),
    quantityMT: Number(quantityMT),
    receiptNumber: String(receiptNumber).trim(),
    warehouseId: String(warehouseId).trim(),
  });
  return sha256Hex(payload);
}

export function computeEventHash({ previousHash, sequence, eventType, payloadSnapshot }) {
  return sha256Hex(canonicalStringify({ eventType, payloadSnapshot, previousHash, sequence }));
}

/**
 * Re-hashes every block in order. Returns { valid, brokenAtSequence }.
 * A block is broken if its sequence has a gap, its previousHash does not link to
 * the prior eventHash, or its stored eventHash differs from the recomputed one.
 */
export function verifyCustodyChain(events) {
  const ordered = [...events].sort((a, b) => a.sequence - b.sequence);
  let expectedPrevious = GENESIS_PREVIOUS_HASH;

  for (let i = 0; i < ordered.length; i += 1) {
    const event = ordered[i];
    const linked = event.sequence === i && event.previousHash === expectedPrevious;
    if (!linked || computeEventHash(event) !== event.eventHash) {
      return { valid: false, brokenAtSequence: event.sequence };
    }
    expectedPrevious = event.eventHash;
  }
  return { valid: true, brokenAtSequence: null };
}
