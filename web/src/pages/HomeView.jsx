import React from 'react';
import {
  Settings,
  Calendar,
  Wallet,
  FolderOpen,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { formatRupiah } from '../utils/format';

export default function HomeView({
  setActiveTab,
  isDark,
  bgCard,
  textMuted,
  todayProgress,
  todayCompleted,
  todayBlocksCount,
  balance,
  totalExpense,
  upcomingToday,
  toggleBlockComplete,
}) {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Halo, Selamat Beraktivitas</h2>
          <p className={`text-sm mt-0.5 ${textMuted}`}>
            Ringkasan produktivitas & keuanganmu hari ini
          </p>
        </div>
        <button
          onClick={() => setActiveTab('settings')}
          className={`p-2.5 rounded-xl border transition ${bgCard} hover:opacity-80`}
          aria-label="Pengaturan"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      <div className={`rounded-2xl p-6 text-white shadow-sm ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-900'}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Produktivitas Hari Ini
          </span>
          <span className="text-sm font-bold text-sky-400">{todayProgress}%</span>
        </div>
        <div className="text-2xl font-bold mb-4">
          {todayCompleted} dari {todayBlocksCount} Jadwal Selesai
        </div>
        <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${todayProgress}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-5 ${bgCard}`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${textMuted}`}>
            Saldo Berjalan
          </p>
          <p className="text-2xl font-bold mt-1">{formatRupiah(balance)}</p>
        </div>
        <div className={`rounded-2xl border p-5 ${bgCard}`}>
          <p className={`text-xs font-semibold uppercase tracking-wide ${textMuted}`}>
            Total Pengeluaran
          </p>
          <p className="text-2xl font-bold mt-1 text-red-500">{formatRupiah(totalExpense)}</p>
        </div>
      </div>

      <div>
        <h3 className="text-base font-bold mb-3">Aksi Cepat</h3>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`rounded-2xl border p-4 flex flex-col items-center gap-2 transition hover:border-blue-500 ${bgCard}`}
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-semibold">Jadwal</span>
          </button>
          <button
            onClick={() => setActiveTab('finance')}
            className={`rounded-2xl border p-4 flex flex-col items-center gap-2 transition hover:border-emerald-500 ${bgCard}`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-semibold">Keuangan</span>
          </button>
          <button
            onClick={() => setActiveTab('assets')}
            className={`rounded-2xl border p-4 flex flex-col items-center gap-2 transition hover:border-amber-500 ${bgCard}`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <FolderOpen className="w-5 h-5" />
            </div>
            <span className="text-xs sm:text-sm font-semibold">Aset</span>
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-base font-bold mb-3">Jadwal Berikutnya (Hari Ini)</h3>
        {upcomingToday.length === 0 ? (
          <div className={`rounded-2xl border p-8 text-center ${bgCard}`}>
            <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto mb-2" />
            <p className={`text-sm font-medium ${textMuted}`}>
              Semua jadwal hari ini sudah selesai!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {upcomingToday.map((b) => (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 flex items-center gap-3 ${bgCard}`}
              >
                <Clock className="w-5 h-5 text-blue-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{b.title}</p>
                  <p className={`text-xs ${textMuted}`}>
                    {b.start_time} - {b.end_time} • {b.category || 'Lainnya'}
                  </p>
                </div>
                <button
                  onClick={() => toggleBlockComplete(b.id)}
                  className="text-xs font-semibold text-blue-500 hover:underline shrink-0"
                >
                  Selesai
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
