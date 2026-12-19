import { Router } from 'express';
import { db } from '../db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const router = Router();

// GET semua time blocks (bisa filter ?date=YYYY-MM-DD)
router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    let query = 'SELECT * FROM time_blocks ORDER BY date DESC, start_time ASC';
    const params: any[] = [];

    if (date) {
      query = 'SELECT * FROM time_blocks WHERE date = ? ORDER BY start_time ASC';
      params.push(date);
    }

    const [rows] = await db.query<RowDataPacket[]>(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil time blocks', error });
  }
});

// POST tambah time block baru
router.post('/', async (req, res) => {
  try {
    const { title, category, date, start_time, end_time, is_recurring = false } = req.body;
    if (!title || !category || !date || !start_time || !end_time) {
      return res.status(400).json({ message: 'Semua field wajib diisi' });
    }

    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO time_blocks (title, category, date, start_time, end_time, is_recurring)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, category, date, start_time, end_time, is_recurring]
    );

    res.status(201).json({
      id: result.insertId,
      title,
      category,
      date,
      start_time,
      end_time,
      is_completed: 0,
      is_recurring: is_recurring ? 1 : 0,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah time block', error });
  }
});

// PATCH toggle status selesai (is_completed)
router.patch('/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query(
      'UPDATE time_blocks SET is_completed = NOT is_completed WHERE id = ?',
      [id]
    );
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM time_blocks WHERE id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Time block tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengubah status time block', error });
  }
});

// DELETE hapus time block
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM time_blocks WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Time block tidak ditemukan' });
    }
    res.json({ message: 'Time block berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus time block', error });
  }
});

export default router;