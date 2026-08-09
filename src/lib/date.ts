/**
 * Date helpers. Everything is stored as a plain `YYYY-MM-DD` string so the mock
 * data, AsyncStorage and a future SQL backend all agree on the same shape.
 *
 * Month and weekday names are written out rather than delegated to `Intl`,
 * because Hermes ships without full locale data on some platforms. Thai dates
 * are shown in the Buddhist era; English dates in the common era.
 */
import type { Lang, Translate } from '@/i18n';

const MONTHS_SHORT: Record<Lang, string[]> = {
  th: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const MONTHS_LONG: Record<Lang, string[]> = {
  th: [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
};

const WEEKDAYS_SHORT_BY_LANG: Record<Lang, string[]> = {
  th: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const WEEKDAYS_LONG_BY_LANG: Record<Lang, string[]> = {
  th: ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

export function weekdaysShort(lang: Lang): string[] {
  return WEEKDAYS_SHORT_BY_LANG[lang];
}

export function weekdaysLong(lang: Lang): string[] {
  return WEEKDAYS_LONG_BY_LANG[lang];
}

/** Parses `YYYY-MM-DD` into a local-midnight Date (never UTC-shifted). */
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Whole days from `a` to `b`; negative when `b` is in the past. */
export function daysBetween(a: string, b: string): number {
  const ms = parseISO(b).getTime() - parseISO(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function weekdayOf(iso: string): number {
  return parseISO(iso).getDay();
}

/** Thai: `3 ส.ค. 68` · English: `3 Aug 26`. */
export function formatDate(iso: string, lang: Lang): string {
  const d = parseISO(iso);
  const year = lang === 'th' ? d.getFullYear() + 543 : d.getFullYear();
  return `${d.getDate()} ${MONTHS_SHORT[lang][d.getMonth()]} ${`${year}`.slice(-2)}`;
}

/** Thai: `3 สิงหาคม 2568` · English: `3 August 2026`. */
export function formatDateLong(iso: string, lang: Lang): string {
  const d = parseISO(iso);
  const year = lang === 'th' ? d.getFullYear() + 543 : d.getFullYear();
  return `${d.getDate()} ${MONTHS_LONG[lang][d.getMonth()]} ${year}`;
}

/** Thai: `จันทร์ 3 ส.ค.` · English: `Monday 3 Aug`. */
export function formatDateWithWeekday(iso: string, lang: Lang): string {
  const d = parseISO(iso);
  return `${WEEKDAYS_LONG_BY_LANG[lang][d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[lang][d.getMonth()]}`;
}

/** Human wording for a due date relative to today. */
export function relativeDayLabel(iso: string, t: Translate, from = todayISO()): string {
  const diff = daysBetween(from, iso);
  if (diff === 0) return t('date.today');
  if (diff === 1) return t('date.tomorrow');
  if (diff === -1) return t('date.yesterday');
  if (diff > 1) return t('date.inDays', { n: diff });
  return t('date.overdueDays', { n: Math.abs(diff) });
}

export function age(birthDate: string, at = todayISO()): number {
  const b = parseISO(birthDate);
  const now = parseISO(at);
  let years = now.getFullYear() - b.getFullYear();
  const beforeBirthday =
    now.getMonth() < b.getMonth() ||
    (now.getMonth() === b.getMonth() && now.getDate() < b.getDate());
  if (beforeBirthday) years -= 1;
  return years;
}
