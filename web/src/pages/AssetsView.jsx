import React from 'react';
import { Plus, FileText, Car, Trash2 } from 'lucide-react';

export default function AssetsView({
  assets,
  onOpenAddModal,
  deleteAsset,
  isDark,
  bgCard,
  textMuted,
}) {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Garasi & Dokumen</h2>
          <p className={`text-sm mt-0.5 ${textMuted}`}>
            Catatan aset kendaraan, elektronik, dan dokumen penting
          </p>
        </div>
        <button
          onClick={onOpenAddModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {assets.map((asset) => (
          <div key={asset.id} className={`rounded-2xl border p-5 flex flex-col gap-3 ${bgCard}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  {asset.kind === 'Dokumen' ? <FileText className="w-5 h-5" /> : <Car className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold text-sm">{asset.name}</h3>
                  <span className={`text-xs ${textMuted}`}>{asset.kind}</span>
                </div>
              </div>
              <button
                onClick={() => deleteAsset(asset.id)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className={`text-xs font-semibold px-3 py-1.5 rounded-lg inline-flex w-fit ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
              {asset.status}
            </div>
            {asset.notes && <p className={`text-xs leading-relaxed ${textMuted}`}>{asset.notes}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
