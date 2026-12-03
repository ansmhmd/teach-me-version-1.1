import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ar } from './ar';
import { en } from './en';
import { fr, type MessageKey } from './fr';

type Lang = 'ar' | 'fr' | 'en';

function isLang(value: string | null | undefined): value is Lang {
  return value === 'ar' || value === 'fr' || value === 'en';
}

type Values = Record<string, string | number> | undefined;

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, values?: Values) => string;
};

const dictionaries = { ar, fr, en } as const;
const STORAGE_KEY = 'teachme.lang';

const I18nContext = createContext<I18nValue | null>(null);

function interpolate(template: string, values: Values): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}

function browserLang(): Lang {
  const candidates =
    navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
  const preferred = candidates.map((value) => value.slice(0, 2).toLowerCase());
  if (preferred.includes('fr')) return 'fr';
  if (preferred.includes('en')) return 'en';
  return 'ar';
}

function readStoredLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLang(stored) ? stored : browserLang();
  } catch {
    return 'ar';
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage can be disabled; language still works for this session.
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);

  const t = useCallback(
    (key: MessageKey, values?: Values) => interpolate(dictionaries[lang][key], values),
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}
