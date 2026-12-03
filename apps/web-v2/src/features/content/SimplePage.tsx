import { Link } from 'react-router-dom';
import { useI18n, type MessageKey } from '@/shared/i18n';
import { buttonClasses } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/States';
import { usePageTitle } from '@/app/usePageTitle';

type Variant =
  | 'courses' | 'bookings' | 'payments' | 'referrals'
  | 'help' | 'terms' | 'privacy';

const content: Record<Variant, { title: MessageKey; body: MessageKey; account?: boolean }> = {
  courses: { title: 'nav.courses', body: 'content.accountBody', account: true },
  bookings: { title: 'nav.bookings', body: 'content.accountBody', account: true },
  payments: { title: 'nav.payments', body: 'content.accountBody', account: true },
  referrals: { title: 'nav.referrals', body: 'content.accountBody', account: true },
  help: { title: 'content.helpTitle', body: 'content.helpBody' },
  terms: { title: 'content.termsTitle', body: 'content.termsBody' },
  privacy: { title: 'content.privacyTitle', body: 'content.privacyBody' },
};

export function SimplePage({ variant }: { variant: Variant }) {
  const { t } = useI18n();
  const page = content[variant];
  usePageTitle(t(page.title));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-extrabold md:text-4xl">{t(page.title)}</h1>
      {page.account ? (
        <EmptyState
          title={t(page.title)}
          body={t(page.body)}
          action={
            <Link to="/tutors" className={buttonClasses('primary')}>
              {t('action.browseTutors')}
            </Link>
          }
        />
      ) : (
        <Card>
          <p className="whitespace-pre-line text-muted">{t(page.body)}</p>
          {variant === 'help' && (
            <p className="mt-4">
              <a className="font-semibold text-accent hover:underline" href="mailto:support@teachme.dz">
                {t('content.helpEmail')}
              </a>
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
