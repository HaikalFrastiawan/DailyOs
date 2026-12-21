import { DAY_NAMES } from './constants';

export function toDateStr(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTxTitle(t) {
  return (
    t.title ||
    t.description ||
    t.note ||
    t.notes ||
    t.judul ||
    t.keterangan ||
    t.memo ||
    t.label ||
    t.name ||
    'Tanpa Judul'
  );
}

export function formatRupiah(num) {
  return 'Rp' + Number(num || 0).toLocaleString('id-ID');
}

export function formatInputDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export function generateDateStrip() {
  const todayStr = toDateStr(new Date());
  const items = [];
  for (let i = -2; i <= 4; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateStr = toDateStr(d);
    items.push({
      dateStr,
      dayName: DAY_NAMES[d.getDay()],
      dayNum: d.getDate(),
      isToday: dateStr === todayStr,
    });
  }
  return items;
}
