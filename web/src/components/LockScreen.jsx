import React from 'react';
import { Lock } from 'lucide-react';

export default function LockScreen({ pinInput, setPinInput, onUnlock }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8 text-blue-400" />
        </div>
        <h1 className="text-xl font-bold mb-1">DailyOS Terkunci</h1>
        <p className="text-sm text-slate-400 mb-6">
          Masukkan PIN simulasi (default: 1234) untuk membuka kunci aplikasi.
        </p>
        <input
          type="password"
          maxLength={4}
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          placeholder="••••"
          className="w-full text-center tracking-[0.5em] text-xl py-3 rounded-xl bg-slate-800 border border-slate-700 text-white mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={onUnlock}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
        >
          Buka Kunci
        </button>
      </div>
    </div>
  );
}
