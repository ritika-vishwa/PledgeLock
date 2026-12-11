import { createHash } from 'node:crypto';
import { Router } from 'express';

const router = Router();
const sha = (value) => createHash('sha256').update(value, 'utf8').digest('hex');
const canonical = (value) => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => canonical(item) ?? 'null').join(',')}]`;
  return `{${Object.keys(value).filter((key) => value[key] !== undefined).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
};
const genesisHash = (r) => sha(JSON.stringify({ commodity: String(r.commodity).trim(), quantityMT: Number(r.quantityMT), receiptNumber: String(r.receiptNumber).trim(), warehouseId: String(r.warehouseId).trim() }));
const eventHash = (previousHash, sequence, eventType, payloadSnapshot) => sha(canonical({ eventType, payloadSnapshot, previousHash, sequence }));

const DEMO = [
  ['WR-2026-8841','Jharkhand Agro Traders','WH-JSR-04','Grade-A Basmati Rice',500,18500000],
  ['WR-2026-8907','Utkal Pulses Pvt Ltd','WH-BBS-02','Toor Dal (Arhar)',320,28800000],
  ['WR-2026-9015','Punjab Wheat Aggregators','WH-LDH-11','Sharbati Wheat',1200,32400000],
  ['WR-2026-9122','Gujarat Castor Exports','WH-AMD-07','Castor Seed',450,27000000],
  ['WR-2026-9230','Bengal Jute Mills Ltd','WH-KOL-03','Raw Jute (TD-5)',800,41600000],
];

let receipts = [];
let events = [];

function appendEvent(receiptNumber, eventType, actorName, payloadSnapshot) {
  const chain = events.filter((event) => event.receiptNumber === receiptNumber).sort((a, b) => a.sequence - b.sequence);
  const last = chain.at(-1);
  const sequence = last ? last.sequence + 1 : 0;
  const previousHash = last ? last.eventHash : '0'.repeat(64);
  const event = { receiptNumber, sequence, eventType, actorName, payloadSnapshot, previousHash, eventHash: eventHash(previousHash, sequence, eventType, payloadSnapshot), createdAt: new Date().toISOString() };
  events.push(event);
  const receipt = receipts.find((item) => item.receiptNumber === receiptNumber);
  if (receipt) receipt.currentHeadHash = event.eventHash;
  return event;
}

function seed() {
  receipts = DEMO.map(([receiptNumber, depositorName, warehouseId, commodity, quantityMT, valuationINR]) => ({ receiptNumber, depositorName, warehouseId, commodity, quantityMT, valuationINR, genesisHash: genesisHash({ receiptNumber, warehouseId, commodity, quantityMT }), currentHeadHash: '0'.repeat(64), status: 'AVAILABLE', activePledge: null }));
  events = [];
  for (const receipt of receipts) {
    const event = appendEvent(receipt.receiptNumber, 'MINTED', 'Warehouse Registry', { receiptNumber: receipt.receiptNumber, depositorName: receipt.depositorName, warehouseId: receipt.warehouseId, commodity: receipt.commodity, quantityMT: receipt.quantityMT, valuationINR: receipt.valuationINR, genesisHash: receipt.genesisHash });
    receipt.currentHeadHash = event.eventHash;
  }
}
seed();

router.get('/receipts', (_req, res) => {
  const pledged = receipts.filter((receipt) => receipt.status === 'PLEDGED');
  res.json({ receipts, kpis: { totalLockedINR: pledged.reduce((sum, receipt) => sum + receipt.valuationINR, 0), blockedDoublePledges: events.filter((event) => event.eventType === 'DOUBLE_PLEDGE_BLOCKED').length, tamperAttempts: events.filter((event) => event.eventType === 'TAMPER_DETECTED').length, pledgedCount: pledged.length, availableCount: receipts.filter((receipt) => receipt.status === 'AVAILABLE').length } });
});

router.post('/receipts/pledge', (req, res) => {
  const body = req.body ?? {};
  const missing = ['receiptNumber','warehouseId','commodity','quantityMT','lenderId','lenderName','loanAmountINR'].filter((key) => body[key] === undefined || body[key] === null || String(body[key]).trim() === '');
  if (missing.length) return res.status(400).json({ status: 'INVALID_REQUEST', message: `Missing required fields: ${missing.join(', ')}` });
  const submitted = { receiptNumber: String(body.receiptNumber).trim(), warehouseId: String(body.warehouseId).trim(), commodity: String(body.commodity).trim(), quantityMT: Number(body.quantityMT) };
  const receipt = receipts.find((item) => item.receiptNumber === submitted.receiptNumber);
  if (!receipt) return res.status(404).json({ status: 'RECEIPT_NOT_FOUND', message: 'Receipt not found', receiptNumber: submitted.receiptNumber });
  const submittedHash = genesisHash(submitted);
  if (submittedHash !== receipt.genesisHash) {
    const fieldDiffs = ['warehouseId','commodity','quantityMT'].filter((field) => receipt[field] !== submitted[field]).map((field) => ({ field, expected: receipt[field], submitted: submitted[field] }));
    const event = appendEvent(receipt.receiptNumber, 'TAMPER_DETECTED', String(body.lenderName), { lenderId: body.lenderId, lenderName: body.lenderName, expectedHash: receipt.genesisHash, submittedHash, fieldDiffs });
    return res.status(422).json({ status: 'INTEGRITY_HASH_MISMATCH', message: 'Submitted collateral fields do not reproduce the receipt genesis hash.', expectedHash: receipt.genesisHash, submittedHash, fieldDiffs, event });
  }
  if (receipt.status === 'PLEDGED') {
    const event = appendEvent(receipt.receiptNumber, 'DOUBLE_PLEDGE_BLOCKED', String(body.lenderName), { attemptedBy: { lenderId: body.lenderId, lenderName: body.lenderName, loanAmountINR: Number(body.loanAmountINR) }, activePledge: receipt.activePledge });
    return res.status(409).json({ status: 'DOUBLE_PLEDGE_DETECTED', message: `${receipt.receiptNumber} is already pledged to ${receipt.activePledge.lenderName}.`, activePledge: receipt.activePledge, event });
  }
  const pledgedAt = new Date();
  const lienCertificateHash = sha(canonical({ genesisHash: receipt.genesisHash, lenderId: String(body.lenderId), loanAmountINR: Number(body.loanAmountINR), pledgedAt: pledgedAt.toISOString(), receiptNumber: receipt.receiptNumber }));
  receipt.activePledge = { lenderId: String(body.lenderId), lenderName: String(body.lenderName), loanAmountINR: Number(body.loanAmountINR), pledgedAt: pledgedAt.toISOString(), lienCertificateHash };
  receipt.status = 'PLEDGED';
  const event = appendEvent(receipt.receiptNumber, 'PLEDGE_APPROVED', String(body.lenderName), { lenderId: String(body.lenderId), lenderName: String(body.lenderName), loanAmountINR: Number(body.loanAmountINR), pledgedAt: pledgedAt.toISOString(), lienCertificateHash, genesisHash: receipt.genesisHash });
  res.json({ status: 'PLEDGE_APPROVED', receipt, lienCertificate: { receiptNumber: receipt.receiptNumber, genesisHash: receipt.genesisHash, lenderId: receipt.activePledge.lenderId, lenderName: receipt.activePledge.lenderName, loanAmountINR: receipt.activePledge.loanAmountINR, pledgedAt: receipt.activePledge.pledgedAt, lienCertificateHash }, event });
});

router.get('/receipts/:receiptNumber/audit', (req, res) => {
  const receipt = receipts.find((item) => item.receiptNumber === req.params.receiptNumber);
  if (!receipt) return res.status(404).json({ status: 'RECEIPT_NOT_FOUND', message: 'Receipt not found' });
  const chain = events.filter((event) => event.receiptNumber === receipt.receiptNumber).sort((a, b) => a.sequence - b.sequence);
  let valid = true;
  let brokenAtSequence = null;
  let previousHash = '0'.repeat(64);
  for (let index = 0; index < chain.length; index += 1) {
    const event = chain[index];
    if (event.sequence !== index || event.previousHash !== previousHash || event.eventHash !== eventHash(event.previousHash, event.sequence, event.eventType, event.payloadSnapshot)) { valid = false; brokenAtSequence = event.sequence; break; }
    previousHash = event.eventHash;
  }
  const head = chain.at(-1);
  res.json({ receipt, events: chain, chainVerification: { valid, brokenAtSequence }, headHashMatches: Boolean(head) && head.eventHash === receipt.currentHeadHash });
});

router.post('/demo/reset', (_req, res) => { seed(); res.json({ status: 'RESET', receipts }); });

export default router;
