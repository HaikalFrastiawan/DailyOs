import React from 'react';
import {
  Download,
  Plus,
  SlidersHorizontal,
  Search,
  X,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Edit3,
  Trash2,
} from 'lucide-react';
import { FILTER_CATEGORIES } from '../utils/constants';
import { formatRupiah, getTxTitle } from '../utils/format';

export default function FinanceView({
  isDark,
  bgCard,
  textMuted,
  balance,
  incomeRatio,
  totalIncome,
  totalExpense,
  expenseBreakdown,
  txSearch,
  setTxSearch,
  txFilter,
  setTxFilter,
  filteredTransactions,
  handleExportCSV,
  openAddTx,
  openBudgetModal,
  openEditTx,
  deleteTx,
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold">Keuangan Pribadi</h2>
          <p className={`text-sm mt-0.5 ${textMuted}`}>
            Pantau pemasukan, pengeluaran, dan batas anggaran
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-sm font-semibold transition hover:opacity-80 ${bgCard}`}
            title="Export CSV"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button
            onClick={openAddTx}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Catat</span>
          </button>
        </div>
      </div>

      <div className={`rounded-2xl p-6 text-white shadow-sm ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-900'}`}>
        <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
          Saldo Berjalan
        </p>
        <p className="text-3xl font-bold mt-1">{formatRupiah(balance)}</p>
        <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden flex mt-4">
          <div className="bg-emerald-500 h-full" style={{ width: `${incomeRatio}%` }} />
          <div className="bg-red-500 h-full" style={{ width: `${100 - incomeRatio}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <p className="text-xs text-emerald-300">Pemasukan ({incomeRatio}%)</p>
            <p className="text-base font-bold mt-0.5">{formatRupiah(totalIncome)}</p>
          </div>
          <div>
            <p className="text-xs text-red-300">Pengeluaran ({100 - incomeRatio}%)</p>
            <p className="text-base font-bold mt-0.5">{formatRupiah(totalExpense)}</p>
          </div>
        </div>
      </div>

      {expenseBreakdown.length > 0 && (
        <div className={`rounded-2xl border p-5 ${bgCard}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm">Analitik & Budget Kategori</h3>
            <button
              onClick={openBudgetModal}
              className="flex items-center gap-1.5 text-xs font-bold text-blue-500 bg-blue-500/10 px-3 py-1.5 rounded-lg hover:bg-blue-500/20 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Atur Budget
            </button>
          </div>
          <div className="space-y-3.5">
            {expenseBreakdown.map((item) => (
              <div key={item.category}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{item.category}</span>
                    {item.isOver && (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-600 font-bold text-[10px]">
                        Melebihi Budget!
                      </span>
                    )}
                    {item.isNear && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">
                        Hampir Habis
                      </span>
                    )}
                  </div>
                  <span className={textMuted}>
                    {item.limit > 0
                      ? `${formatRupiah(item.amount)} / ${formatRupiah(item.limit)} (${item.budgetPercent}%)`
                      : `${formatRupiah(item.amount)} (${item.sharePercent}%)`}
                  </span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${item.fillPercent}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border ${bgCard}`}>
          <Search className={`w-4 h-4 ${textMuted}`} />
          <input
            type="text"
            value={txSearch}
            onChange={(e) => setTxSearch(e.target.value)}
            placeholder="Cari transaksi atau kategori..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          {txSearch && (
            <button onClick={() => setTxSearch('')}>
              <X className={`w-4 h-4 ${textMuted}`} />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTER_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setTxFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition ${
                txFilter === cat
                  ? 'bg-blue-600 text-white border-blue-600'
                  : `${bgCard} ${textMuted} hover:border-blue-400`
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center ${bgCard}`}>
          <Wallet className={`w-9 h-9 mx-auto mb-2 ${textMuted}`} />
          <p className={`text-sm font-medium ${textMuted}`}>
            Tidak ada transaksi yang cocok.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTransactions.map((item) => {
            const isIncome = item.type === 'INCOME';
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex items-center gap-3.5 ${bgCard}`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isIncome ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
                  }`}
                >
                  {isIncome ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{getTxTitle(item)}</p>
                  <p className={`text-xs ${textMuted}`}>
                    {item.category || 'Lainnya'} {item.date ? `• ${String(item.date).slice(0, 10)}` : ''}
                  </p>
                </div>
                <p className={`font-bold text-sm shrink-0 ${isIncome ? 'text-emerald-500' : 'text-red-500'}`}>
                  {isIncome ? '+' : '-'}
                  {formatRupiah(item.amount)}
                </p>
                <div className="flex items-center gap-1 ml-1">
                  <button
                    onClick={() => openEditTx(item)}
                    className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-500/10"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteTx(item.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
