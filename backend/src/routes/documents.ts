import { Router } from 'express';
import { db } from '../db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const router = Router();

// GET semua dokumen
router.get('/', async (_req, res) => {
  try {
    const [rows] = await db.query<RowDataPacket[]>(
      'SELECT * FROM documents ORDER BY created_at DESC, id DESC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil dokumen', error });
  }
});

// POST tambah dokumen baru
router.post('/', async (req, res) => {
  try {
    const {
      title,
      category,
      reference_number = null,
      file_uri = '',
      expiry_date = null,
      notes = '',
    } = req.body;

    if (!title || !category) {
      return res.status(400).json({ message: 'Title dan category wajib diisi' });
    }

    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO documents (title, category, reference_number, file_uri, expiry_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, category, reference_number, file_uri, expiry_date, notes]
    );

    res.status(201).json({
      id: result.insertId,
      title,
      category,
      reference_number,
      file_uri,
      expiry_date,
      notes,
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambah dokumen', error });
  }
});

// DELETE hapus dokumen
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM documents WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Dokumen tidak ditemukan' });
    }
    res.json({ message: 'Dokumen berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus dokumen', error });
  }
});

export default router;