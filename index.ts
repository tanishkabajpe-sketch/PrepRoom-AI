import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { apiRouter } from './routes/api.js';
import { getSarvamStatus } from './services/sarvamAdapter.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: [CLIENT_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRouter);

app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'PrepRoom AI Backend',
    status: 'running',
    dataMode: getSarvamStatus().mode,
    docs: '/api/health | /api/catalog | /api/sessions',
  });
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[PrepRoom Server Error]', err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  const sarvam = getSarvamStatus();
  console.log(`\n🚀 PrepRoom AI server running on http://localhost:${PORT}`);
  console.log(`   Mode: ${sarvam.mode.toUpperCase()} (Sarvam API Ready — add keys in .env later)\n`);
});
