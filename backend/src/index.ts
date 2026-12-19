import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './db';
import timeBlocksRouter from './routes/timeBlocks';
import transactionsRouter from './routes/transactions';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// Cek koneksi server & database
app.get('/api/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', message: 'Backend DailyOS & MySQL terhubung!' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Gagal terhubung ke MySQL', error });
  }
});

// Routes API
app.use('/api/time-blocks', timeBlocksRouter);
app.use('/api/transactions', transactionsRouter);

app.listen(PORT, () => {
  console.log(`Server DailyOS berjalan di http://localhost:${PORT}`);
});