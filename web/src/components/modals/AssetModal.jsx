import React from 'react';
import { X } from 'lucide-react';

export default function AssetModal({
  isOpen,
  onClose,
  onSubmit,
  assetForm,
  setAssetForm,
  bgCard,
  bgInput,
  textMuted,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-xl ${bgCard}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Tambah Aset / Dokumen</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Nama Aset / Dokumen</label>
          <input
            type="text"
            required
            value={assetForm.name}
            onChange={(e) => setAssetForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Contoh: Laptop Kerja / STNK"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${bgInput}`}
          />
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Jenis</label>
          <select
            value={assetForm.kind}
            onChange={(e) => setAssetForm((p) => ({ ...p, kind: e.target.value }))}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${bgInput}`}
          >
            <option value="Kendaraan">Kendaraan</option>
            <option value="Elektronik">Elektronik</option>
            <option value="Dokumen">Dokumen</option>
          </select>
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Status</label>
          <input
            type="text"
            value={assetForm.status}
            onChange={(e) => setAssetForm((p) => ({ ...p, status: e.target.value }))}
            placeholder="Contoh: Aktif • Pajak s/d Des 2027"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${bgInput}`}
          />
        </div>
        <div>
          <label className={`text-xs font-bold block mb-1 ${textMuted}`}>Catatan</label>
          <textarea
            rows={2}
            value={assetForm.notes}
            onChange={(e) => setAssetForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Catatan servis, lokasi penyimpanan, dll."
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${bgInput}`}
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
        >
          Simpan
        </button>
      </form>
    </div>
  );
}
