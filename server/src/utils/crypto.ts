import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign as cryptoSign,
  verify as cryptoVerify,
} from 'node:crypto';

export const GENESIS_PREVIOUS_HASH = '0'.repeat(64);

export interface CanonicalReceiptInput {
  receiptNumber: string;
  commodity: string;
  quantityMT: number;
  warehouseLocation: string;
  declaredValueINR: number;
  issuerName: string;
  issuedAt: string;
}

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  const maybeToJson = value as { toJSON?: () => unknown };
  if (typeof maybeToJson.toJSON === 'function') {
    return canonicalStringify(maybeToJson.toJSON());
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalStringify(v) ?? 'null').join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(',')}}`;
}

export function buildCanonicalReceipt(input: CanonicalReceiptInput): CanonicalReceiptInput {
  return {
    commodity: String(input.commodity).trim(),
    declaredValueINR: Number(input.declaredValueINR),
    issuedAt: String(input.issuedAt).trim(),
    issuerName: String(input.issuerName).trim(),
    quantityMT: Number(input.quantityMT),
    receiptNumber: String(input.receiptNumber).trim(),
    warehouseLocation: String(input.warehouseLocation).trim(),
  };
}

export function computeReceiptFingerprint(input: CanonicalReceiptInput): string {
  return sha256Hex(canonicalStringify(buildCanonicalReceipt(input)));
}

export interface Ed25519KeyPairResult {
  publicKeyBase64: string;
  privateKeyPem: string;
  keyFingerprint: string;
}

export function generateEd25519KeyPair(): Ed25519KeyPairResult {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const spkiDer = publicKey.export({ type: 'spki', format: 'der' });
  const publicKeyBase64 = spkiDer.toString('base64');
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const keyFingerprint = sha256Hex(publicKeyBase64);
  return { publicKeyBase64, privateKeyPem, keyFingerprint };
}

export function signPayloadEd25519(canonicalPayload: string, privateKeyPem: string): string {
  const keyObj = createPrivateKey(privateKeyPem);
  const sig = cryptoSign(null, Buffer.from(canonicalPayload, 'utf8'), keyObj);
  return sig.toString('base64');
}

export function verifySignatureEd25519(
  canonicalPayload: string,
  signatureBase64: string,
  publicKeyBase64: string,
): boolean {
  try {
    const keyObj = createPublicKey({
      key: Buffer.from(publicKeyBase64, 'base64'),
      format: 'der',
      type: 'spki',
    });
    return cryptoVerify(
      null,
      Buffer.from(canonicalPayload, 'utf8'),
      keyObj,
      Buffer.from(signatureBase64, 'base64'),
    );
  } catch {
    return false;
  }
}

export interface ChainEventHashInput {
  sequence: number;
  prevHash: string;
  eventType: string;
  actorName: string;
  timestamp: string;
  payload: Record<string, unknown>;
}

export function computeEventHash(input: ChainEventHashInput): string {
  return sha256Hex(
    canonicalStringify({
      actorName: input.actorName,
      eventType: input.eventType,
      payload: input.payload,
      prevHash: input.prevHash,
      sequence: input.sequence,
      timestamp: input.timestamp,
    }),
  );
}

export interface VerifiableChainEvent extends ChainEventHashInput {
  hash: string;
}

export interface ChainVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenAtSequence: number | null;
}

export function verifyCustodyChain(events: VerifiableChainEvent[]): ChainVerificationResult {
  const ordered = [...events].sort((a, b) => a.sequence - b.sequence);
  let expectedPrev = GENESIS_PREVIOUS_HASH;
  let checkedCount = 0;

  for (let i = 0; i < ordered.length; i += 1) {
    const ev = ordered[i];
    checkedCount += 1;
    const recomputed = computeEventHash({
      sequence: ev.sequence,
      prevHash: ev.prevHash,
      eventType: ev.eventType,
      actorName: ev.actorName,
      timestamp: ev.timestamp,
      payload: ev.payload ?? {},
    });
    if (ev.sequence !== i || ev.prevHash !== expectedPrev || recomputed !== ev.hash) {
      return { valid: false, checkedCount, brokenAtSequence: ev.sequence };
    }
    expectedPrev = ev.hash;
  }

  return { valid: true, checkedCount, brokenAtSequence: null };
}
