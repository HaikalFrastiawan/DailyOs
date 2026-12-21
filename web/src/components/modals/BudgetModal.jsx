import React from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../../utils/constants';
import { formatInputDigits } from '../../utils/format';

export default function BudgetModal({
  isOpen,
  onClose,
  onSubmit,
  budgetDrafts,
  setBudgetDrafts,
  bgCard,
  bgInput,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-xl ${bgCard}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Atur Budget Bulanan</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {EXPENSE_CATEGORIES.map((cat) => (
            <div key={cat} className="flex items-center gap-3">
              <span className="w-24 text-sm font-semibold">{cat}</span>
              <input
                type="text"
                placeholder="Contoh: 1.500.000"
                value={budgetDrafts[cat] || ''}
                onChange={(e) =>
                  setBudgetDrafts((p) => ({ ...p, [cat]: formatInputDigits(e.target.value) }))
                }
                className={`flex-1 px-3 py-2 rounded-xl border text-sm ${bgInput}`}
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
        >
          Simpan Budget
        </button>
      </form>
    </div>
  );
}
