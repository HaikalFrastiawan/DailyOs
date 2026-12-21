import React from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../utils/constants';
import { formatInputDigits } from '../../utils/format';

export default function TransactionModal({
  isOpen,
  onClose,
  onSubmit,
  editingTxId,
  txForm,
  setTxForm,
  onTypeChange,
  bgCard,
  bgInput,
  textMuted,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-xl ${bgCard}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{editingTxId ? 'Edit Transaksi' : 'Catat Transaksi'}</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onTypeChange('EXPENSE')}
            className={`py-2.5 rounded-xl text-sm font-bold border transition ${
              txForm.type === 'EXPENSE'
                ? 'bg-red-600 text-white border-red-600'
                : bgInput
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => onTypeChange('INCOME')}
            className={`py-2.5 rounded-xl text-sm font-bold border transition ${
              txForm.type === 'INCOME'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : bgInput
            }`}
          >
            Pemasukan
          </button>
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Judul</label>
          <input
            type="text"
            required
            value={txForm.title}
            onChange={(e) => setTxForm((p) => ({ ...p, title: e.target.value }))}
            placeholder={txForm.type === 'INCOME' ? 'Contoh: Gaji Bulanan' : 'Contoh: Makan Siang'}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${bgInput}`}
          />
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Nominal (Rp)</label>
          <input
            type="text"
            required
            value={txForm.amountInput}
            onChange={(e) => setTxForm((p) => ({ ...p, amountInput: formatInputDigits(e.target.value) }))}
            placeholder="100.000"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${bgInput}`}
          />
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1.5 ${textMuted}`}>Kategori</label>
          <div className="flex flex-wrap gap-2">
            {(txForm.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setTxForm((p) => ({ ...p, category: cat }))}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  txForm.category === cat
                    ? txForm.type === 'INCOME'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-blue-600 text-white border-blue-600'
                    : bgInput
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
        >
          {editingTxId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
        </button>
      </form>
    </div>
  );
}
