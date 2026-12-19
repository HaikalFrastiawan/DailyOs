import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './db';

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

app.listen(PORT, () => {
  console.log(`Server DailyOS berjalan di http://localhost:${PORT}`);
});