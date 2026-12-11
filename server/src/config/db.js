import dns from 'node:dns';
import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set. Configure server/.env before starting the server.');
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[db] connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    // On Windows, Node's c-ares resolver may default to 127.0.0.1 and reject SRV lookups.
    if (err?.code === 'ECONNREFUSED' && err?.syscall === 'querySrv') {
      console.warn('[db] SRV lookup refused by local DNS; retrying with 8.8.8.8 / 1.1.1.1...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const conn = await mongoose.connect(uri);
      console.log(`[db] connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    }
    throw err;
  }
}
