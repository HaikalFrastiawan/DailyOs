import React from 'react';
import { TrendingUp } from 'lucide-react';
import { formatRupiah } from '../utils/format';

export default function ReviewView({
  overallCompletionRate,
  completedTasks,
  totalTasks,
  totalIncome,
  assetsCount,
  weeklyBarData,
  isDark,
  bgCard,
  textMuted,
}) {
  return (
    <>
      <div>
        <h2 className="text-2xl font-bold">Weekly Review</h2>
        <p className={`text-sm mt-0.5 ${textMuted}`}>
          Evaluasi penyelesaian jadwal & arus kas mingguan
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`rounded-2xl border p-5 ${bgCard}`}>
          <p className={`text-xs font-semibold uppercase ${textMuted}`}>Rasio Selesai</p>
          <p className="text-2xl font-bold mt-1 text-emerald-500">{overallCompletionRate}%</p>
          <p className={`text-xs mt-1 ${textMuted}`}>
            {completedTasks} dari {totalTasks} jadwal
          </p>
        </div>
        <div className={`rounded-2xl border p-5 ${bgCard}`}>
          <p className={`text-xs font-semibold uppercase ${textMuted}`}>Total Pemasukan</p>
          <p className="text-2xl font-bold mt-1">{formatRupiah(totalIncome)}</p>
        </div>
        <div className={`rounded-2xl border p-5 ${bgCard}`}>
          <p className={`text-xs font-semibold uppercase ${textMuted}`}>Total Aset Tercatat</p>
          <p className="text-2xl font-bold mt-1">{assetsCount} Item</p>
        </div>
      </div>

      <div className={`rounded-2xl border p-6 ${bgCard}`}>
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          <h3 className="font-bold text-sm">Produktivitas 7 Hari</h3>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
          {weeklyBarData.map((d) => (
            <div key={d.dateStr} className="flex flex-col items-center gap-2 h-full justify-end">
              <span className={`text-[11px] font-bold ${textMuted}`}>{d.pct}%</span>
              <div className={`w-full max-w-[40px] h-28 rounded-xl flex items-end overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <div
                  className={`w-full rounded-xl transition-all duration-300 ${d.isToday ? 'bg-blue-500' : 'bg-emerald-500'}`}
                  style={{ height: `${Math.max(d.pct, d.total > 0 ? 8 : 0)}%` }}
                />
              </div>
              <span className={`text-xs font-semibold ${d.isToday ? 'text-blue-500' : textMuted}`}>
                {d.dayName}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
