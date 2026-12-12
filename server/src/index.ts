import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { connectDB } from './config/db.js';
import { Pledge } from './models/Pledge.js';
import { sendError } from './middleware/auth.js';
import auditAndPublicRoutes from './routes/auditAndPublicRoutes.js';
import authRoutes from './routes/authRoutes.js';
import pledgeRoutes from './routes/pledgeRoutes.js';
import receiptRoutes from './routes/receiptRoutes.js';
import { seedIfEmpty } from './seed.js';

try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // Ignore if .env is absent
}

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN?.split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins?.length ? allowedOrigins : true,
    credentials: true,
  }),
);
app.use((_req, res, next) => {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  next();
});
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'pledgelock-server',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', authRoutes);
app.use('/api', receiptRoutes);
app.use('/api', pledgeRoutes);
app.use('/api', auditAndPublicRoutes);

app.use((_req, res) => {
  sendError(res, 404, 'NOT_FOUND', 'Requested API endpoint does not exist.');
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[server]', err);
  sendError(res, 500, 'INTERNAL_ERROR', err.message || 'Internal server error');
});

const PORT = Number(process.env.PORT) || 5000;

await connectDB();
await Pledge.syncIndexes();
await seedIfEmpty();
console.log('[db] Pledge partial unique index synced');

app.listen(PORT, () => console.log(`[server] PledgeLock listening on :${PORT}`));
