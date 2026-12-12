import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { CustodyEvent } from './models/CustodyEvent.js';
import { Pledge } from './models/Pledge.js';
import { WarehouseReceipt } from './models/WarehouseReceipt.js';
import { appendCustodyEvent } from './services/custodyLedger.js';
import { computeGenesisHash } from './utils/hashUtils.js';

try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // Ignore if .env is absent; environment variables may be injected externally.
}

const DEMO_RECEIPTS = [
  {
    receiptNumber: 'WR-2026-8841',
    depositorName: 'Jharkhand Agro Traders',
    warehouseId: 'WH-JSR-04',
    commodity: 'Grade-A Basmati Rice',
    quantityMT: 500,
    valuationINR: 18500000, // ₹1,85,00,000
  },
  {
    receiptNumber: 'WR-2026-8907',
    depositorName: 'Utkal Pulses Pvt Ltd',
    warehouseId: 'WH-BBS-02',
    commodity: 'Toor Dal (Arhar)',
    quantityMT: 320,
    valuationINR: 28800000,
  },
  {
    receiptNumber: 'WR-2026-9015',
    depositorName: 'Punjab Wheat Aggregators',
    warehouseId: 'WH-LDH-11',
    commodity: 'Sharbati Wheat',
    quantityMT: 1200,
    valuationINR: 32400000,
  },
  {
    receiptNumber: 'WR-2026-9122',
    depositorName: 'Gujarat Castor Exports',
    warehouseId: 'WH-AMD-07',
    commodity: 'Castor Seed',
    quantityMT: 450,
    valuationINR: 27000000,
  },
  {
    receiptNumber: 'WR-2026-9230',
    depositorName: 'Bengal Jute Mills Ltd',
    warehouseId: 'WH-KOL-03',
    commodity: 'Raw Jute (TD-5)',
    quantityMT: 800,
    valuationINR: 41600000,
  },
];

/**
 * Ensures the partial unique index on Pledge is active, clears all 3 collections,
 * and seeds 5 realistic Indian e-NWRs with sequence-0 MINTED custody events.
 */
export async function seedDatabase() {
  await Promise.all([
    WarehouseReceipt.syncIndexes(),
    Pledge.syncIndexes(),
    CustodyEvent.syncIndexes(),
  ]);
  await Promise.all([
    WarehouseReceipt.deleteMany({}),
    Pledge.deleteMany({}),
    CustodyEvent.deleteMany({}),
  ]);

  const docs = DEMO_RECEIPTS.map((r) => {
    const genesisHash = computeGenesisHash(r);
    return {
      ...r,
      genesisHash,
      currentHeadHash: genesisHash,
      status: 'AVAILABLE',
    };
  });

  await WarehouseReceipt.insertMany(docs);

  for (const r of docs) {
    await appendCustodyEvent({
      receiptNumber: r.receiptNumber,
      eventType: 'MINTED',
      actorName: 'WDRA Warehouse Registry',
      payloadSnapshot: {
        receiptNumber: r.receiptNumber,
        depositorName: r.depositorName,
        warehouseId: r.warehouseId,
        commodity: r.commodity,
        quantityMT: r.quantityMT,
        valuationINR: r.valuationINR,
        genesisHash: r.genesisHash,
      },
    });
  }

  return { receipts: docs.length };
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  try {
    await connectDB();
    const { receipts } = await seedDatabase();
    console.log(`[seed] ${receipts} e-NWRs minted (all AVAILABLE), partial unique index synced`);
  } catch (err) {
    console.error('[seed] failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
