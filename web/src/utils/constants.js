export const STORAGE_KEYS = {
  BUDGETS: 'dailyos_web_budgets',
  ASSETS: 'dailyos_web_assets',
  DARK_MODE: 'dailyos_web_dark_mode',
  APP_LOCK: 'dailyos_web_app_lock',
};

export const SCHEDULE_CATEGORIES = ['Kerja', 'Kuliah', 'Olahraga', 'Pribadi', 'Istirahat', 'Lainnya'];
export const EXPENSE_CATEGORIES = ['Makan', 'Transport', 'Tagihan', 'Belanja', 'Kesehatan', 'Lainnya'];
export const INCOME_CATEGORIES = ['Gaji', 'Bonus', 'Freelance', 'Usaha', 'Investasi', 'Lainnya'];
export const FILTER_CATEGORIES = [
  'Semua',
  ...Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])),
];

export const CATEGORY_COLORS = {
  Makan: '#F97316',
  Transport: '#3B82F6',
  Tagihan: '#EF4444',
  Belanja: '#A855F7',
  Kesehatan: '#EC4899',
  Gaji: '#10B981',
  Bonus: '#14B8A6',
  Freelance: '#06B6D4',
  Usaha: '#0EA5E9',
  Investasi: '#6366F1',
  Lainnya: '#64748B',
};

export const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const SEED_ASSETS = [
  {
    id: 1,
    name: 'Honda PCX 160 ABS',
    kind: 'Kendaraan',
    status: 'Aktif • Pajak s/d Nov 2027',
    notes: 'Servis berkala terakhir di 12.000 km. Ganti oli rutin tiap 3.000 km.',
  },
  {
    id: 2,
    name: 'BPKB & STNK Kendaraan',
    kind: 'Dokumen',
    status: 'Aman di Brankas',
    notes: 'Salinan digital tersimpan terenkripsi.',
  },
];
