import React from 'react';
import { Plus, Calendar, CheckCircle2, Circle, Edit3, Trash2 } from 'lucide-react';

export default function ScheduleView({
  filteredBlocks,
  dateStrip,
  selectedDate,
  setSelectedDate,
  openAddBlock,
  openEditBlock,
  toggleBlockComplete,
  deleteBlock,
  bgCard,
  textMuted,
}) {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Time Blocking</h2>
          <p className={`text-sm mt-0.5 ${textMuted}`}>
            {filteredBlocks.filter((b) => b.is_completed).length}/{filteredBlocks.length} jadwal selesai di tanggal ini
          </p>
        </div>
        <button
          onClick={openAddBlock}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Jadwal</span>
        </button>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {dateStrip.map((d) => {
          const active = d.dateStr === selectedDate;
          return (
            <button
              key={d.dateStr}
              onClick={() => setSelectedDate(d.dateStr)}
              className={`min-w-[74px] flex-1 py-3 px-3 rounded-2xl border flex flex-col items-center gap-0.5 transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : `${bgCard} hover:border-blue-400`
              }`}
            >
              <span className={`text-xs font-semibold ${active ? 'text-slate-300' : textMuted}`}>
                {d.isToday ? 'Hari Ini' : d.dayName}
              </span>
              <span className="text-lg font-bold">{d.dayNum}</span>
            </button>
          );
        })}
      </div>

      {filteredBlocks.length === 0 ? (
        <div className={`rounded-2xl border p-12 text-center ${bgCard}`}>
          <Calendar className={`w-10 h-10 mx-auto mb-2 ${textMuted}`} />
          <p className={`text-sm font-medium ${textMuted}`}>
            Belum ada jadwal di tanggal ini.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredBlocks.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 flex items-center gap-3.5 transition ${bgCard} ${
                item.is_completed ? 'opacity-65' : ''
              }`}
            >
              <button
                onClick={() => toggleBlockComplete(item.id)}
                className="shrink-0"
                aria-label="Toggle Selesai"
              >
                {item.is_completed ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                ) : (
                  <Circle className={`w-6 h-6 ${textMuted}`} />
                )}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`font-semibold text-sm ${item.is_completed ? 'line-through' : ''}`}>
                  {item.title}
                </p>
                <p className={`text-xs mt-0.5 ${textMuted}`}>
                  {item.start_time} - {item.end_time} • {item.category || 'Lainnya'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEditBlock(item)}
                  className="p-2 rounded-lg transition hover:bg-blue-500/10 text-blue-500"
                  aria-label="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteBlock(item.id)}
                  className="p-2 rounded-lg transition hover:bg-red-500/10 text-red-500"
                  aria-label="Hapus"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
