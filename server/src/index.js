import cors from 'cors';
import express from 'express';
import { connectDB } from './config/db.js';
import { requireAuth } from './middleware/auth.js';
import { Pledge } from './models/Pledge.js';
import authRoutes from './routes/authRoutes.js';
import pledgeRoutes from './routes/pledgeRoutes.js';

try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // Ignore if .env is absent; environment variables may be injected externally.
}

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN
  ?.split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'pledgelock-server',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', requireAuth, pledgeRoutes);

app.use((_req, res) => res.status(404).json({ code: 'NOT_FOUND', message: 'Route not found' }));

// eslint-disable-next-line no-unused-vars -- Express requires 4 arguments for error middleware
app.use((err, _req, res, _next) => {
  console.error('[server]', err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: err.message });
});

const PORT = Number(process.env.PORT) || 5000;

await connectDB();
await Pledge.syncIndexes();
console.log('[db] Pledge partial unique index synced');

app.listen(PORT, () => console.log(`[server] PledgeLock listening on :${PORT}`));
