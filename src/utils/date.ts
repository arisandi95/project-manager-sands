import type { BillingCycle, ExpiryUrgency } from '../types';

const JAKARTA_TZ = 'Asia/Jakarta';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const dateFormatterId = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: JAKARTA_TZ,
});

const dateTimeFormatterId = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: JAKARTA_TZ,
});

/** Tanggal hari ini di zona waktu Asia/Jakarta dalam format YYYY-MM-DD. */
export function getTodayJakarta(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function parseIsoDateUtc(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const timestamp = Date.parse(`${isoDate}T00:00:00Z`);
  return Number.isNaN(timestamp) ? null : timestamp;
}

/** Hitung selisih hari dari hari ini (Asia/Jakarta) menuju expiryDate (YYYY-MM-DD). */
export function getDaysRemaining(expiryDate: string): number {
  const target = parseIsoDateUtc(expiryDate);
  const today = parseIsoDateUtc(getTodayJakarta());
  if (target === null || today === null) return 0;
  return Math.round((target - today) / MS_PER_DAY);
}

export function getExpiryUrgency(expiryDate: string): ExpiryUrgency {
  const days = getDaysRemaining(expiryDate);
  if (days < 0) return 'overdue';
  if (days <= 7) return 'critical';
  if (days <= 30) return 'warning';
  return 'safe';
}

export function formatRemainingLabel(expiryDate: string): string {
  const days = getDaysRemaining(expiryDate);
  if (days < 0) return `Lewat ${Math.abs(days)} hari`;
  if (days === 0) return 'Hari ini';
  if (days === 1) return 'Besok';
  return `${days} hari lagi`;
}

/** Format YYYY-MM-DD ke format Indonesia penuh (contoh: 30 Desember 2026). */
export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const dt = new Date(`${isoDate}T05:00:00Z`); // aman untuk Asia/Jakarta (+07:00)
    if (!Number.isNaN(dt.getTime())) {
      return dateFormatterId.format(dt);
    }
  }
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dateFormatterId.format(dt);
}

/** Format ISO timestamp ke tanggal dan jam Indonesia singkat. */
export function formatDateTimeId(isoString: string): string {
  if (!isoString) return '-';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return isoString;
  return `${dateTimeFormatterId.format(dt)} WIB`;
}

/** Majukan tanggal YYYY-MM-DD sesuai siklus tagihan (bulanan/tahunan). */
export function advanceExpiryDate(isoDate: string, cycle: BillingCycle): string {
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : getTodayJakarta();
  const [yStr, mStr, dStr] = baseDate.split('-');
  const year = Number(yStr);
  const month = Number(mStr); // 1-12
  const day = Number(dStr);

  if (cycle === 'tahunan') {
    const targetYear = year + 1;
    const maxDay = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
    const clampedDay = Math.min(day, maxDay);
    return `${targetYear}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  }

  // bulanan
  const totalMonths = year * 12 + (month - 1) + 1;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const maxDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}
