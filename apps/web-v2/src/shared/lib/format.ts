import type { Lang } from '@/shared/i18n';

/** Amounts are stored in minor units (centimes of a dinar). */
export function formatDzd(minorUnits: number, lang: Lang): string {
  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-DZ';
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(minorUnits / 100);
  return lang === 'ar' ? `${amount} د.ج` : `${amount} DA`;
}

export function formatDate(value: string | Date, lang: Lang): string {
  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-DZ' : 'en-GB';
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}
