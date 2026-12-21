import React from 'react';
import { X } from 'lucide-react';
import { SCHEDULE_CATEGORIES } from '../../utils/constants';

export default function ScheduleModal({
  isOpen,
  onClose,
  onSubmit,
  editingBlockId,
  blockForm,
  setBlockForm,
  bgCard,
  bgInput,
  textMuted,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-xl ${bgCard}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{editingBlockId ? 'Edit Jadwal' : 'Tambah Jadwal'}</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Judul Kegiatan</label>
          <input
            type="text"
            required
            value={blockForm.title}
            onChange={(e) => setBlockForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Contoh: Meeting Proyek"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${bgInput}`}
          />
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1.5 ${textMuted}`}>Kategori</label>
          <div className="flex flex-wrap gap-2">
            {SCHEDULE_CATEGORIES.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setBlockForm((p) => ({ ...p, category: cat }))}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  blockForm.category === cat
                    ? 'bg-blue-600 text-white border-blue-600'
                    : `${bgInput}`
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Mulai</label>
            <input
              type="time"
              value={blockForm.start_time}
              onChange={(e) => setBlockForm((p) => ({ ...p, start_time: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl border text-sm ${bgInput}`}
            />
          </div>
          <div>
            <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Selesai</label>
            <input
              type="time"
              value={blockForm.end_time}
              onChange={(e) => setBlockForm((p) => ({ ...p, end_time: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl border text-sm ${bgInput}`}
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
        >
          {editingBlockId ? 'Simpan Perubahan' : 'Simpan Jadwal'}
        </button>
      </form>
    </div>
  );
}
