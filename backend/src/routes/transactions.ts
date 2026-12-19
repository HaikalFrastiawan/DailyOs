import { Router } from 'express';
import { db } from '../db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const router = Router();

// GET semua transaksi
router.get('/', async (_req, res) => {
  try {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM transactions ORDER BY transaction_date DESC, id DESC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil transaksi', error });
  }
});

// POST tambah transaksi baru
router.post('/', async (req, res) => {
  try {
    const { type, category, amount, notes = '', transaction_date } = req.body;
    if (!type || !category || !amount) {
      return res.status(400).json({ message: 'Type, category, dan amount wajib diisi' });
    }

    const txDate = transaction_date || new Date().toISOString().slice(0, 19).replace('T', ' ');

    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO transactions (type, category, amount, notes, transaction_date)
       VALUES (?, ?, ?, ?, ?)`,
      [type, category, amount, notes, txDate]
    );

    res.status(201).json({
      id: result.insertId,
      type,
      category,
      amount: Number(amount),
      notes,
      transaction_date: txDate,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah transaksi', error });
  }
});

// DELETE hapus transaksi
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM transactions WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }
    res.json({ message: 'Transaksi berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus transaksi', error });
  }
});

export default router;