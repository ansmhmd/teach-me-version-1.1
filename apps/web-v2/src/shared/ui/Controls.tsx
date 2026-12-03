import { Desktop, Moon, Sun } from '@phosphor-icons/react';
import { useI18n, languages } from '@/shared/i18n';
import { useTheme, type Theme } from '@/shared/theme/provider';
import { cn } from '@/shared/lib/cn';

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Language</span>
      <select
        value={lang}
        onChange={(event) => setLang(event.target.value as typeof lang)}
        className="min-h-9 rounded-sm border border-border bg-surface px-2 text-sm"
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code} dir={language.dir}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const themeIcons = { light: Sun, dark: Moon, system: Desktop } as const;
const themeOrder: Theme[] = ['light', 'dark', 'system'];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const Icon = themeIcons[theme];
  const next = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length] ?? 'system';
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Theme: ${theme}. Switch to ${next}.`}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-sm border border-border bg-surface',
        'hover:bg-surface-2',
      )}
    >
      <Icon aria-hidden="true" weight="regular" className="size-4" />
    </button>
  );
}
