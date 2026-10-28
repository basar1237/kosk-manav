import { UNITS, type Unit } from '@shared/constants';

export { formatTL } from '@shared/pricing';

// 1.5 → "1,5"
export const formatNumber = (n: number) =>
  new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(n);

export const unitLabel = (unit: Unit | string) => UNITS[unit as Unit]?.label ?? unit;

export const formatQty = (qty: number, unit: Unit | string) => `${formatNumber(qty)} ${unitLabel(unit)}`;

export const unitStep = (unit: Unit | string) => UNITS[unit as Unit] ?? UNITS.adet;

export const formatDateTime = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' }).format(d);
};

export const formatTime = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '';

// Türkçe karakter duyarlı arama normalizasyonu
export const normalize = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();

// Telefonu 10 haneye indirger (sunucu ile aynı kural)
export const phoneDigits = (p: string) => p.replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '');
