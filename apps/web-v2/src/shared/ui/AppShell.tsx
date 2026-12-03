import { Link, NavLink, Outlet } from 'react-router-dom';
import { env } from '@/config/env';
import { useI18n, type MessageKey } from '@/shared/i18n';
import { LanguageSwitcher, ThemeToggle } from './Controls';

const navItems: ReadonlyArray<{ to: string; key: MessageKey }> = [
  { to: '/tutors', key: 'nav.tutors' },
  { to: '/courses', key: 'nav.courses' },
  { to: '/bookings', key: 'nav.bookings' },
  { to: '/payments', key: 'nav.payments' },
  { to: '/referrals', key: 'nav.referrals' },
  { to: '/help', key: 'nav.help' },
];

export function AppShell() {
  const { t } = useI18n();

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-fg"
      >
        {t('action.browseTutors')}
      </a>

      {env.VITE_DEMO_MODE && (
        <div
          role="status"
          className="bg-accent-soft px-4 py-2 text-center text-sm font-medium text-accent"
        >
          {t('demo.banner')}
        </div>
      )}

      <header className="glass-header border-b border-border">
        <div className="container-page flex min-h-16 flex-wrap items-center gap-3 py-3">
          <Link to="/" className="flex flex-col items-start gap-0.5 rounded-sm">
            <img
              src="/brand/teach-me-horizontal.svg"
              alt="Teach Me"
              width={802}
              height={203}
              className="h-8 w-auto"
            />
            <span className="text-xs font-medium text-muted">{t('brand.tagline')}</span>
          </Link>

          <div className="ms-auto flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>

          <nav aria-label="Primary" className="-mb-3 w-full overflow-x-auto">
            <ul className="flex min-w-max items-center gap-1">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `block min-h-11 rounded-sm px-3 py-2 text-sm font-medium transition-colors ${
                        isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-text'
                      }`
                    }
                  >
                    {t(item.key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="container-page py-8 md:py-12">
        <Outlet />
      </main>

      <footer className="glass-header border-t border-border">
        <div className="container-page flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.rights')}</p>
          <ul className="flex flex-wrap items-center gap-4">
            <li><Link className="hover:text-accent" to="/legal/terms">{t('footer.terms')}</Link></li>
            <li><Link className="hover:text-accent" to="/legal/privacy">{t('footer.privacy')}</Link></li>
            <li><Link className="hover:text-accent" to="/help">{t('footer.contact')}</Link></li>
            <li><Link className="hover:text-accent" to="/style-guide">{t('nav.styleGuide')}</Link></li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
