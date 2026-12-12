#!/usr/bin/env node
/**
 * PledgeLock Offline Proof Pack Verifier
 * Zero external dependencies — uses only built-in Node.js modules (node:fs, node:crypto).
 *
 * Usage: node verify-proofpack.js proofpack-WR-1042.json
 */

import fs from 'node:fs';
import crypto from 'node:crypto';

const GENESIS_PREV_HASH = '0'.repeat(64);

function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalStringify(v) ?? 'null').join(',')}]`;
  }
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`).join(',')}}`;
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function buildCanonicalReceipt(r) {
  return {
    commodity: String(r.commodity).trim(),
    declaredValueINR: Number(r.declaredValueINR),
    issuedAt: String(r.issuedAt).trim(),
    issuerName: String(r.issuerName).trim(),
    quantityMT: Number(r.quantityMT),
    receiptNumber: String(r.receiptNumber).trim(),
    warehouseLocation: String(r.warehouseLocation).trim(),
  };
}

function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Usage: node verify-proofpack.js <proofpack-file.json>');
    process.exit(1);
  }

  let pack;
  try {
    pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error(`Failed to read Proof Pack JSON: ${err.message}`);
    process.exit(1);
  }

  if (!pack?.receipt || !pack?.fingerprint || !pack?.signature || !pack?.public_key || !Array.isArray(pack?.custody_chain)) {
    console.error('Invalid Proof Pack schema: missing required fields.');
    process.exit(1);
  }

  let allOk = true;

  // 1. Recompute canonical SHA-256 fingerprint
  const canonical = buildCanonicalReceipt(pack.receipt);
  const canonicalPayload = canonicalStringify(canonical);
  const recomputedFingerprint = sha256Hex(canonicalPayload);

  if (recomputedFingerprint === pack.fingerprint) {
    console.log(`✅ FINGERPRINT MATCHES (${recomputedFingerprint})`);
  } else {
    console.error('❌ FINGERPRINT MISMATCH');
    console.error(`   Expected: ${pack.fingerprint}`);
    console.error(`   Computed: ${recomputedFingerprint}`);
    allOk = false;
  }

  // 2. Verify ed25519 signature
  let sigValid = false;
  try {
    const publicKeyObj = crypto.createPublicKey({
      key: Buffer.from(pack.public_key, 'base64'),
      format: 'der',
      type: 'spki',
    });
    sigValid = crypto.verify(
      null,
      Buffer.from(canonicalPayload, 'utf8'),
      publicKeyObj,
      Buffer.from(pack.signature, 'base64'),
    );
  } catch (err) {
    console.error(`❌ SIGNATURE ERROR: ${err.message}`);
  }

  if (sigValid) {
    console.log('✅ SIGNATURE VALID (ed25519)');
  } else {
    console.error('❌ SIGNATURE INVALID');
    allOk = false;
  }

  // 3. Recompute hash chain from genesis
  const ordered = [...pack.custody_chain].sort((a, b) => a.sequence - b.sequence);
  let expectedPrev = GENESIS_PREV_HASH;
  let chainOk = ordered.length > 0;
  let failureReason = '';

  for (let i = 0; i < ordered.length; i += 1) {
    const ev = ordered[i];
    if (ev.sequence !== i) {
      chainOk = false;
      failureReason = `sequence gap at index ${i} (found ${ev.sequence})`;
      break;
    }
    if (ev.prevHash !== expectedPrev) {
      chainOk = false;
      failureReason = `prevHash mismatch at sequence ${ev.sequence}`;
      break;
    }
    const recomputedEventHash = sha256Hex(
      canonicalStringify({
        actorName: ev.actor,
        eventType: ev.eventType,
        payload: ev.payload ?? {},
        prevHash: ev.prevHash,
        sequence: ev.sequence,
        timestamp: ev.timestamp,
      }),
    );
    if (recomputedEventHash !== ev.hash) {
      chainOk = false;
      failureReason = `event hash mismatch at sequence ${ev.sequence}`;
      break;
    }
    expectedPrev = ev.hash;
  }

  if (chainOk) {
    console.log(`✅ CHAIN INTACT (${ordered.length} custody blocks verified from genesis)`);
  } else {
    console.error(`❌ CHAIN BROKEN (${failureReason || 'empty chain'})`);
    allOk = false;
  }

  process.exit(allOk ? 0 : 1);
}

main();
