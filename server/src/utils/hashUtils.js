import { createHash } from 'node:crypto';

/** previousHash used by the sequence-0 (MINTED) block of every custody chain. */
export const GENESIS_PREVIOUS_HASH = '0'.repeat(64);

export function sha256Hex(input) {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Deterministic JSON serialization with recursively sorted object keys so hashes
 * remain invariant across Mongoose lean/document round-trips.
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
 * Keys are strictly alphabetical: commodity, quantityMT, receiptNumber, warehouseId.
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
 * Re-hashes every block in ascending sequence order and checks previousHash links.
 * Returns { valid, checkedCount, brokenAtSequence }.
 */
export function verifyCustodyChain(events) {
  const ordered = [...events].sort((a, b) => a.sequence - b.sequence);
  let expectedPrevious = GENESIS_PREVIOUS_HASH;
  let checkedCount = 0;

  for (let i = 0; i < ordered.length; i += 1) {
    const event = ordered[i];
    checkedCount += 1;
    const linked = event.sequence === i && event.previousHash === expectedPrevious;
    if (!linked || computeEventHash(event) !== event.eventHash) {
      return { valid: false, checkedCount, brokenAtSequence: event.sequence };
    }
    expectedPrevious = event.eventHash;
  }

  return { valid: true, checkedCount, brokenAtSequence: null };
}
