import React from 'react';
import { Moon, Sun } from 'lucide-react';

export default function Sidebar({
  navItems,
  activeTab,
  setActiveTab,
  isDark,
  setIsDark,
  bgCard,
  textMuted,
}) {
  return (
    <aside
      className={`hidden md:flex md:flex-col md:w-64 border-r shrink-0 sticky top-0 h-screen p-5 ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
          D
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight">DailyOS</h1>
          <p className={`text-xs ${textMuted}`}>LifeTrack Web</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <button
        onClick={() => setIsDark(!isDark)}
        className={`mt-4 flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition ${bgCard}`}
      >
        <span className="flex items-center gap-2">
          {isDark ? <Moon className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
          {isDark ? 'Mode Gelap' : 'Mode Terang'}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          {isDark ? 'ON' : 'OFF'}
        </span>
      </button>
    </aside>
  );
}
