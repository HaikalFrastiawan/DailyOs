import { Router } from 'express';
import { db } from '../db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const router = Router();

// GET semua aset
router.get('/', async (_req, res) => {
  try {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM assets ORDER BY created_at DESC, id DESC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data aset', error });
  }
});

// POST tambah aset baru
router.post('/', async (req, res) => {
  try {
    const { name, type, current_odometer = null } = req.body;
    if (!name || !type) {
      return res.status(400).json({ message: 'Name dan type wajib diisi' });
    }

    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO assets (name, type, current_odometer)
       VALUES (?, ?, ?)`,
      [name, type, current_odometer]
    );

    res.status(201).json({
      id: result.insertId,
      name,
      type,
      current_odometer,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah aset', error });
  }
});

// DELETE hapus aset
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM assets WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Aset tidak ditemukan' });
    }
    res.json({ message: 'Aset berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus aset', error });
  }
});

export default router;