export interface CollateralFields {
  receiptNumber: string;
  warehouseId: string;
  commodity: string;
  quantityMT: number | string;
}

/**
 * CRITICAL INVARIANT — must stay byte-identical to server/src/utils/hashUtils.js
 * (computeGenesisHash). Keys are strictly alphabetical:
 * commodity, quantityMT, receiptNumber, warehouseId.
 */
export async function computeGenesisHashClient(fields: CollateralFields): Promise<string> {
  const payload = JSON.stringify({
    commodity: String(fields.commodity).trim(),
    quantityMT: Number(fields.quantityMT),
    receiptNumber: String(fields.receiptNumber).trim(),
    warehouseId: String(fields.warehouseId).trim(),
  });
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
