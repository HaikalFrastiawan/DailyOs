import React from 'react';
import { Moon, Sun, Lock, ShieldCheck } from 'lucide-react';

export default function SettingsView({
  isDark,
  setIsDark,
  appLockEnabled,
  setAppLockEnabled,
  setIsLocked,
  showToast,
  bgCard,
  textMuted,
}) {
  return (
    <>
      <div>
        <h2 className="text-2xl font-bold">Pengaturan</h2>
        <p className={`text-sm mt-0.5 ${textMuted}`}>
          Sesuaikan tema dan keamanan aplikasi web
        </p>
      </div>

      <div className={`rounded-2xl border divide-y ${bgCard} ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {isDark ? <Moon className="w-5 h-5 text-blue-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
            <div>
              <p className="font-bold text-sm">Mode Gelap (Dark Mode)</p>
              <p className={`text-xs mt-0.5 ${textMuted}`}>Tersimpan otomatis di browser</p>
            </div>
          </div>
          <button
            onClick={() => setIsDark(!isDark)}
            className={`w-12 h-7 rounded-full p-1 transition ${isDark ? 'bg-blue-600' : 'bg-slate-300'}`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                isDark ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Lock className="w-5 h-5 text-blue-500" />
            <div>
              <p className="font-bold text-sm">Kunci Aplikasi (Simulasi PIN)</p>
              <p className={`text-xs mt-0.5 ${textMuted}`}>Amankan akses data keuangan & dokumen</p>
            </div>
          </div>
          <button
            onClick={() => {
              const next = !appLockEnabled;
              setAppLockEnabled(next);
              showToast(next ? 'Kunci PIN diaktifkan' : 'Kunci PIN dinonaktifkan');
            }}
            className={`w-12 h-7 rounded-full p-1 transition ${appLockEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                appLockEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {appLockEnabled && (
        <button
          onClick={() => setIsLocked(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
        >
          <ShieldCheck className="w-4 h-4" />
          Kunci Aplikasi Sekarang
        </button>
      )}
    </>
  );
}
