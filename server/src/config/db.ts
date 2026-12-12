import dns from 'node:dns';
import mongoose from 'mongoose';

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    throw new Error('MONGO_URI is not set. Configure server/.env before starting the server.');
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[db] connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err: unknown) {
    const e = err as { code?: string; syscall?: string };
    if (e?.code === 'ECONNREFUSED' && e?.syscall === 'querySrv') {
      console.warn('[db] SRV lookup refused by local DNS; retrying with 8.8.8.8 / 1.1.1.1...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const conn = await mongoose.connect(uri);
      console.log(`[db] connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    }
    throw err;
  }
}
