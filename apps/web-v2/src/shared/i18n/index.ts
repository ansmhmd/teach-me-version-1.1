export { fr, type MessageKey } from './fr';
export { en } from './en';
export { ar } from './ar';
export { I18nProvider, useI18n } from './provider';

export type Lang = 'ar' | 'fr' | 'en';

export const languages: ReadonlyArray<{ code: Lang; label: string; dir: 'ltr' | 'rtl' }> = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'en', label: 'English', dir: 'ltr' },
];

export function isLang(value: string | null | undefined): value is Lang {
  return value === 'ar' || value === 'fr' || value === 'en';
}
