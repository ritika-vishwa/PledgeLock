import { pathToFileURL } from 'node:url';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { CustodyEvent } from './models/CustodyEvent.js';
import { FlagEvent } from './models/FlagEvent.js';
import { Pledge } from './models/Pledge.js';
import { SystemSettings } from './models/SystemSettings.js';
import { User } from './models/User.js';
import { WarehouseReceipt, type WarehouseReceiptDoc } from './models/WarehouseReceipt.js';
import { appendCustodyEvent } from './services/custodyLedger.js';
import {
  buildCanonicalReceipt,
  canonicalStringify,
  computeReceiptFingerprint,
  generateEd25519KeyPair,
  sha256Hex,
  signPayloadEd25519,
} from './utils/crypto.js';

try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // Ignore if .env is absent
}

const DEMO_RECEIPTS = [
  {
    receiptNumber: 'WR-1042',
    commodity: 'Basmati Rice',
    quantityMT: 500,
    warehouseLocation: 'Karnal Agri Hub · WH-KNL-04',
    declaredValueINR: 32500000,
    issuerName: 'WDRA Central Warehousing Corp',
    issuedAt: '2026-12-01T09:15:00.000Z',
  },
  {
    receiptNumber: 'WR-1043',
    commodity: 'Wheat',
    quantityMT: 1200,
    warehouseLocation: 'Ludhiana Grain Silo · WH-LDH-11',
    declaredValueINR: 33600000,
    issuerName: 'WDRA Central Warehousing Corp',
    issuedAt: '2026-12-02T11:30:00.000Z',
  },
  {
    receiptNumber: 'WR-1044',
    commodity: 'Turmeric',
    quantityMT: 280,
    warehouseLocation: 'Erode Spice Depot · WH-ERD-02',
    declaredValueINR: 42000000,
    issuerName: 'WDRA Central Warehousing Corp',
    issuedAt: '2026-11-28T08:45:00.000Z',
  },
  {
    receiptNumber: 'WR-1045',
    commodity: 'Basmati Rice',
    quantityMT: 650,
    warehouseLocation: 'Amritsar Cold Storage · WH-AMR-07',
    declaredValueINR: 42250000,
    issuerName: 'WDRA Central Warehousing Corp',
    issuedAt: '2026-12-05T14:20:00.000Z',
  },
  {
    receiptNumber: 'WR-1046',
    commodity: 'Wheat',
    quantityMT: 900,
    warehouseLocation: 'Indore Central Depot · WH-IND-05',
    declaredValueINR: 25200000,
    issuerName: 'WDRA Central Warehousing Corp',
    issuedAt: '2026-12-07T10:10:00.000Z',
  },
  {
    receiptNumber: 'WR-1047',
    commodity: 'Turmeric',
    quantityMT: 190,
    warehouseLocation: 'Nizamabad Agro Vault · WH-NZB-03',
    declaredValueINR: 28500000,
    issuerName: 'WDRA Central Warehousing Corp',
    issuedAt: '2026-12-09T16:00:00.000Z',
  },
];

export async function seedDatabase() {
  await Pledge.syncIndexes();

  await Promise.all([
    User.deleteMany({}),
    WarehouseReceipt.deleteMany({}),
    Pledge.deleteMany({}),
    CustodyEvent.deleteMany({}),
    FlagEvent.deleteMany({}),
    SystemSettings.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('demo1234', 10);

  const [lenderMaker, lenderChecker, warehouseUser, auditorUser] = await User.insertMany([
    {
      email: 'lender@demo.com',
      passwordHash,
      name: 'Arjun Mehta',
      orgName: 'State Bank of India',
      role: 'lender',
    },
    {
      email: 'checker@demo.com',
      passwordHash,
      name: 'Priya Nair',
      orgName: 'State Bank of India',
      role: 'lender',
    },
    {
      email: 'warehouse@demo.com',
      passwordHash,
      name: 'Vikram Singh',
      orgName: 'WDRA Central Warehousing Corp',
      role: 'warehouse',
    },
    {
      email: 'auditor@demo.com',
      passwordHash,
      name: 'Kavita Rao',
      orgName: 'WDRA Regulatory Audit',
      role: 'auditor',
    },
  ]);

  const keyPair = generateEd25519KeyPair();
  await SystemSettings.create({
    key: 'singleton',
    activeKeyId: 'KEY-WDRA-2026-01',
    publicKeyBase64: keyPair.publicKeyBase64,
    privateKeyPem: keyPair.privateKeyPem,
    keyFingerprint: keyPair.keyFingerprint,
    rotatedAt: new Date('2026-11-01T00:00:00.000Z'),
    fourEyesEnabled: true,
    fourEyesThresholdINR: 2500000,
    maxLtvPercent: 75,
  });

  const receipts: WarehouseReceiptDoc[] = [];
  for (const r of DEMO_RECEIPTS) {
    const canonical = buildCanonicalReceipt(r);
    const receiptFingerprint = computeReceiptFingerprint(canonical);
    const signature = signPayloadEd25519(canonicalStringify(canonical), keyPair.privateKeyPem);

    const created = await WarehouseReceipt.create({
      ...canonical,
      receiptFingerprint,
      signature,
      publicKey: keyPair.publicKeyBase64,
      currentHeadHash: receiptFingerprint,
      status: 'available',
    });

    await appendCustodyEvent({
      receiptId: created._id,
      receiptNumber: created.receiptNumber,
      eventType: 'MINTED',
      actorName: warehouseUser.name,
      actorRole: warehouseUser.role,
      location: created.warehouseLocation,
      timestamp: r.issuedAt,
      payload: {
        receiptNumber: created.receiptNumber,
        commodity: created.commodity,
        quantityMT: created.quantityMT,
        declaredValueINR: created.declaredValueINR,
        receiptFingerprint,
      },
    });

    receipts.push(created.toObject() as unknown as WarehouseReceiptDoc);
  }

  const [wr1042, wr1043, wr1044, wr1045, wr1046] = receipts;

  // Helper to seed full active pledge lifecycle
  async function seedActivePledge(
    receipt: WarehouseReceiptDoc,
    amountINR: number,
    baseDayIso: string,
  ) {
    const ltvPercent = Math.round((amountINR / receipt.declaredValueINR) * 100);
    const baseMs = new Date(baseDayIso).getTime();
    const ts = (offsetHours: number) => new Date(baseMs + offsetHours * 3600_000).toISOString();

    const pledge = await Pledge.create({
      receiptId: receipt._id,
      receiptNumber: receipt.receiptNumber,
      receiptFingerprint: receipt.receiptFingerprint,
      makerUserId: String(lenderMaker._id),
      makerName: lenderMaker.name,
      checkerUserId: String(lenderChecker._id),
      checkerName: lenderChecker.name,
      lenderOrgName: lenderMaker.orgName,
      amountINR,
      ltvPercent,
      status: 'active',
      custodyChecklist: {
        goodsPresent: true,
        sealIntact: true,
        quantityMatches: true,
        confirmedBy: warehouseUser.name,
        confirmedAt: new Date(ts(2)),
      },
      fourEyesId: `4E-${receipt.receiptNumber}-884`,
      disbursedAt: new Date(ts(5)),
      pledgedAt: new Date(ts(6)),
    });

    await WarehouseReceipt.updateOne({ _id: receipt._id }, { $set: { status: 'pledged' } });

    await appendCustodyEvent({
      receiptId: receipt._id,
      receiptNumber: receipt.receiptNumber,
      eventType: 'PLEDGE_REQUESTED',
      actorName: lenderMaker.name,
      actorRole: 'lender',
      location: lenderMaker.orgName,
      timestamp: ts(1),
      payload: { pledgeId: String(pledge._id), amountINR, ltvPercent },
    });
    await appendCustodyEvent({
      receiptId: receipt._id,
      receiptNumber: receipt.receiptNumber,
      eventType: 'CUSTODY_CONFIRMED',
      actorName: warehouseUser.name,
      actorRole: 'warehouse',
      location: receipt.warehouseLocation,
      timestamp: ts(2),
      payload: { goodsPresent: true, sealIntact: true, quantityMatches: true },
    });
    await appendCustodyEvent({
      receiptId: receipt._id,
      receiptNumber: receipt.receiptNumber,
      eventType: 'PLEDGE_VERIFIED',
      actorName: lenderChecker.name,
      actorRole: 'lender',
      location: lenderChecker.orgName,
      timestamp: ts(4),
      payload: { checkerName: lenderChecker.name, fourEyesId: pledge.fourEyesId },
    });
    await appendCustodyEvent({
      receiptId: receipt._id,
      receiptNumber: receipt.receiptNumber,
      eventType: 'PLEDGE_ACTIVATED',
      actorName: lenderChecker.name,
      actorRole: 'lender',
      location: lenderChecker.orgName,
      timestamp: ts(6),
      payload: { amountINR, status: 'active' },
    });

    return pledge;
  }

  // 1 & 2: Two active pledges on WR-1042 and WR-1043 (WR-1043 intentionally high LTV for breach watch)
  const activePledge1 = await seedActivePledge(wr1042, 21000000, '2026-12-03T09:00:00.000Z');
  await seedActivePledge(wr1043, 24200000, '2026-12-04T10:00:00.000Z');

  // 3: One historical released pledge on WR-1044
  const releasedPledge = await Pledge.create({
    receiptId: wr1044._id,
    receiptNumber: wr1044.receiptNumber,
    receiptFingerprint: wr1044.receiptFingerprint,
    makerUserId: String(lenderMaker._id),
    makerName: lenderMaker.name,
    checkerUserId: String(lenderChecker._id),
    checkerName: lenderChecker.name,
    lenderOrgName: lenderMaker.orgName,
    amountINR: 25000000,
    ltvPercent: 60,
    status: 'released',
    custodyChecklist: {
      goodsPresent: true,
      sealIntact: true,
      quantityMatches: true,
      confirmedBy: warehouseUser.name,
      confirmedAt: new Date('2026-11-29T12:00:00.000Z'),
    },
    fourEyesId: '4E-WR-1044-210',
    disbursedAt: new Date('2026-11-29T14:00:00.000Z'),
    pledgedAt: new Date('2026-11-29T10:00:00.000Z'),
    releasedAt: new Date('2026-12-06T16:30:00.000Z'),
  });
  await WarehouseReceipt.updateOne({ _id: wr1044._id }, { $set: { status: 'released' } });
  await appendCustodyEvent({
    receiptId: wr1044._id,
    receiptNumber: wr1044.receiptNumber,
    eventType: 'PLEDGE_REQUESTED',
    actorName: lenderMaker.name,
    actorRole: 'lender',
    location: lenderMaker.orgName,
    timestamp: '2026-11-29T10:00:00.000Z',
    payload: { pledgeId: String(releasedPledge._id), amountINR: 25000000, ltvPercent: 60 },
  });
  await appendCustodyEvent({
    receiptId: wr1044._id,
    receiptNumber: wr1044.receiptNumber,
    eventType: 'CUSTODY_CONFIRMED',
    actorName: warehouseUser.name,
    actorRole: 'warehouse',
    location: wr1044.warehouseLocation,
    timestamp: '2026-11-29T12:00:00.000Z',
    payload: { goodsPresent: true, sealIntact: true, quantityMatches: true },
  });
  await appendCustodyEvent({
    receiptId: wr1044._id,
    receiptNumber: wr1044.receiptNumber,
    eventType: 'PLEDGE_ACTIVATED',
    actorName: lenderChecker.name,
    actorRole: 'lender',
    location: lenderChecker.orgName,
    timestamp: '2026-11-29T14:00:00.000Z',
    payload: { amountINR: 25000000, status: 'active' },
  });
  await appendCustodyEvent({
    receiptId: wr1044._id,
    receiptNumber: wr1044.receiptNumber,
    eventType: 'PLEDGE_RELEASED',
    actorName: lenderMaker.name,
    actorRole: 'lender',
    location: lenderMaker.orgName,
    timestamp: '2026-12-06T16:30:00.000Z',
    payload: { pledgeId: String(releasedPledge._id), releasedAt: '2026-12-06T16:30:00.000Z' },
  });

  // 4: One requested pledge on WR-1045 (pending warehouse custody confirmation)
  const requestedPledge = await Pledge.create({
    receiptId: wr1045._id,
    receiptNumber: wr1045.receiptNumber,
    receiptFingerprint: wr1045.receiptFingerprint,
    makerUserId: String(lenderMaker._id),
    makerName: lenderMaker.name,
    lenderOrgName: lenderMaker.orgName,
    amountINR: 26000000,
    ltvPercent: 62,
    status: 'requested',
    pledgedAt: new Date('2026-12-10T09:15:00.000Z'),
  });
  await WarehouseReceipt.updateOne({ _id: wr1045._id }, { $set: { status: 'in_flight' } });
  await appendCustodyEvent({
    receiptId: wr1045._id,
    receiptNumber: wr1045.receiptNumber,
    eventType: 'PLEDGE_REQUESTED',
    actorName: lenderMaker.name,
    actorRole: 'lender',
    location: lenderMaker.orgName,
    timestamp: '2026-12-10T09:15:00.000Z',
    payload: { pledgeId: String(requestedPledge._id), amountINR: 26000000, ltvPercent: 62 },
  });

  // Seed 2 flag events (1 DOUBLE_PLEDGE_ATTEMPT, 1 RECEIPT_HASH_MISMATCH)
  const doublePledgeTimestamp = '2026-12-08T11:42:10.000Z';
  await FlagEvent.create({
    receiptId: wr1042._id,
    receiptNumber: wr1042.receiptNumber,
    type: 'DOUBLE_PLEDGE_ATTEMPT',
    actorName: 'HDFC Bank Agri Desk',
    actorEmail: 'credit@hdfc-demo.com',
    lenderOrgName: 'HDFC Bank',
    timestamp: doublePledgeTimestamp,
    detail: {
      enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
      attemptedAmountINR: 19500000,
      priorPledge: {
        lenderOrgName: activePledge1.lenderOrgName,
        pledged_at: activePledge1.pledgedAt.toISOString(),
        amount: activePledge1.amountINR,
        status: activePledge1.status,
      },
    },
  });
  await appendCustodyEvent({
    receiptId: wr1042._id,
    receiptNumber: wr1042.receiptNumber,
    eventType: 'DOUBLE_PLEDGE_BLOCKED',
    actorName: 'HDFC Bank Agri Desk',
    actorRole: 'lender',
    location: 'HDFC Bank',
    timestamp: doublePledgeTimestamp,
    payload: {
      code: 'DOUBLE_PLEDGE_DETECTED',
      enforcedBy: 'MONGODB_PARTIAL_UNIQUE_INDEX (E11000)',
      priorLender: activePledge1.lenderOrgName,
    },
  });

  const tamperedActualFingerprint = sha256Hex(
    canonicalStringify({
      ...buildCanonicalReceipt(DEMO_RECEIPTS[4]),
      quantityMT: 1350,
    }),
  );
  const tamperTimestamp = '2026-12-09T15:18:45.000Z';
  await FlagEvent.create({
    receiptId: wr1046._id,
    receiptNumber: wr1046.receiptNumber,
    type: 'RECEIPT_HASH_MISMATCH',
    actorName: 'External Broker Submission',
    actorEmail: 'ops@broker-demo.com',
    lenderOrgName: 'ICICI Commodities',
    timestamp: tamperTimestamp,
    detail: {
      expected_fingerprint: wr1046.receiptFingerprint,
      actual_fingerprint: tamperedActualFingerprint,
      tamperedField: 'quantityMT',
      expectedValue: 900,
      submittedValue: 1350,
    },
  });
  await appendCustodyEvent({
    receiptId: wr1046._id,
    receiptNumber: wr1046.receiptNumber,
    eventType: 'TAMPER_DETECTED',
    actorName: 'External Broker Submission',
    actorRole: 'lender',
    location: 'ICICI Commodities',
    timestamp: tamperTimestamp,
    payload: {
      code: 'RECEIPT_HASH_MISMATCH',
      expected_fingerprint: wr1046.receiptFingerprint,
      actual_fingerprint: tamperedActualFingerprint,
    },
  });

  return {
    users: 4,
    receipts: receipts.length,
    pledges: 4,
    flags: 2,
  };
}

export async function seedIfEmpty(): Promise<void> {
  const [userCount, receiptCount] = await Promise.all([
    User.countDocuments(),
    WarehouseReceipt.countDocuments(),
  ]);
  if (userCount === 0 || receiptCount === 0) {
    console.log('[seed] Empty database detected — running initial idempotent seed...');
    const res = await seedDatabase();
    console.log(
      `[seed] Seeded ${res.users} users, ${res.receipts} receipts, ${res.pledges} pledges, ${res.flags} flags`,
    );
  }
}

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  try {
    await connectDB();
    const res = await seedDatabase();
    console.log('[seed] Complete:', res);
  } catch (err: unknown) {
    console.error('[seed] Failed:', (err as Error).message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
