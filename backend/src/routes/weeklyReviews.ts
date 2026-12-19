import { Router } from 'express';
import { db } from '../db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const router = Router();

// GET semua weekly reviews
router.get('/', async (_req, res) => {
  try {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM weekly_reviews ORDER BY week_start_date DESC, id DESC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil weekly reviews', error });
  }
});

// POST tambah weekly review baru
router.post('/', async (req, res) => {
  try {
    const {
      week_start_date,
      week_end_date,
      total_workout_done = 0,
      total_expense = 0,
      wins_note = '',
      blocker_note = '',
      next_focus_note = '',
    } = req.body;

    if (!week_start_date || !week_end_date) {
      return res
        .status(400)
        .json({ message: 'week_start_date dan week_end_date wajib diisi' });
    }

    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO weekly_reviews
       (week_start_date, week_end_date, total_workout_done, total_expense, wins_note, blocker_note, next_focus_note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        week_start_date,
        week_end_date,
        total_workout_done,
        total_expense,
        wins_note,
        blocker_note,
        next_focus_note,
      ]
    );

    res.status(201).json({
      id: result.insertId,
      week_start_date,
      week_end_date,
      total_workout_done,
      total_expense,
      wins_note,
      blocker_note,
      next_focus_note,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menyimpan weekly review', error });
  }
});

// DELETE hapus weekly review
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM weekly_reviews WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Weekly review tidak ditemukan' });
    }
    res.json({ message: 'Weekly review berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus weekly review', error });
  }
});

export default router;