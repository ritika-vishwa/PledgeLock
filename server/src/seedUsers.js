import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';

try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // Ignore if .env is absent.
}

export const DEMO_PASSWORD = 'pledgelock123';

const DEMO_USERS = [
  {
    name: 'SBI Collateral Desk',
    email: 'sbi@pledgelock.demo',
    role: 'LENDER_A',
    lenderId: 'LENDER_SBI',
    lenderName: 'Lender A: SBI',
  },
  {
    name: 'HDFC Collateral Desk',
    email: 'hdfc@pledgelock.demo',
    role: 'LENDER_B',
    lenderId: 'LENDER_HDFC',
    lenderName: 'Lender B: HDFC',
  },
  {
    name: 'Regulator Auditor',
    email: 'auditor@pledgelock.demo',
    role: 'AUDITOR',
    lenderId: 'AUDITOR',
    lenderName: 'Regulator Auditor',
  },
];

// Idempotent: upserts by email, so running it twice never duplicates users.
export async function seedUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const u of DEMO_USERS) {
    await User.updateOne({ email: u.email }, { $set: { ...u, passwordHash } }, { upsert: true });
  }
  return DEMO_USERS.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await connectDB();
  await User.syncIndexes();
  const count = await seedUsers();
  console.log(`[seed] ${count} demo users ready (password: ${DEMO_PASSWORD})`);
  await mongoose.disconnect();
}