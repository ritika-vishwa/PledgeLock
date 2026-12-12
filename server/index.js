import cors from 'cors';
import express from 'express';
import pledgeRoutes from './pledgeRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') ?? true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'pledgelock-server', timestamp: new Date().toISOString() });
});
app.use('/api/auth', authRoutes);
app.use('/api', pledgeRoutes);

app.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

// eslint-disable-next-line no-unused-vars -- Express requires the 4-arg signature
app.use((err, _req, res, _next) => {
  console.error('[server]', err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: err.message });
});

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => console.log(`[server] PledgeLock listening on :${PORT}`));
