import { useI18n } from '@/shared/i18n';
import { usePageTitle } from '@/app/usePageTitle';
import { Badge, VerifiedBadge } from './Badge';
import { Button, buttonClasses } from './Button';
import { Card, Skeleton } from './Card';
import { EmptyState, ErrorState } from './States';
import { StatusTimeline } from './StatusTimeline';

const colorTokens = [
  'bg', 'bg-auth', 'surface', 'surface-2', 'border', 'text', 'text-muted', 'text-subtle',
  'accent', 'accent-hover', 'accent-fg', 'accent-soft', 'accent-sky',
  'success', 'warning', 'danger', 'info',
] as const;

const typeSizes = ['text-xs', 'text-sm', 'text-base', 'text-xl', 'text-2xl', 'text-3xl', 'text-4xl'] as const;

export function StyleGuidePage() {
  const { t } = useI18n();
  usePageTitle(t('style.title'));

  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="text-3xl font-extrabold md:text-4xl">{t('style.title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('style.subtitle')}</p>
      </header>

      <section aria-labelledby="colors-title">
        <h2 id="colors-title" className="text-xl font-semibold">{t('style.colors')}</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {colorTokens.map((token) => (
            <li key={token} className="surface-card overflow-hidden">
              <div
                className="h-16 w-full border-b border-border"
                style={{ background: `var(--${token})` }}
                aria-hidden="true"
              />
              <p className="p-2 font-mono text-xs">{token}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="type-title">
        <h2 id="type-title" className="text-xl font-semibold">{t('style.type')}</h2>
        <Card className="mt-4 flex flex-col gap-2">
          {typeSizes.map((size) => (
            <p key={size} className={size}>
              {size} — Sample text 1234 DA
            </p>
          ))}
          <p className="font-mono text-base">Tabular figures — 1 200,50 DA</p>
        </Card>
      </section>

      <section aria-labelledby="buttons-title">
        <h2 id="buttons-title" className="text-xl font-semibold">{t('style.buttons')}</h2>
        <Card className="mt-4 flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
          <a href="#buttons-title" className={buttonClasses('primary')}>Link as button</a>
        </Card>
      </section>

      <section aria-labelledby="states-title">
        <h2 id="states-title" className="text-xl font-semibold">{t('style.states')}</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <EmptyState title={t('common.emptyTitle')} body={t('common.emptyBody')} />
          <ErrorState onRetry={() => undefined} />
          <Card>
            <p className="mb-3 font-semibold">Skeleton & badges</p>
            <Skeleton className="mb-3 h-8 w-full" />
            <div className="flex flex-wrap gap-2">
              <Badge>Neutral</Badge>
              <Badge tone="warning">Warning</Badge>
              <Badge tone="danger">Danger</Badge>
              <VerifiedBadge label={t('common.verified')} />
            </div>
          </Card>
        </div>
      </section>

      <section aria-labelledby="timeline-title">
        <h2 id="timeline-title" className="text-xl font-semibold">Status timeline</h2>
        <Card className="mt-4">
          <StatusTimeline
            current={2}
            steps={[
              { id: 'booked', label: 'Booked' },
              { id: 'paid', label: 'Paid' },
              { id: 'confirmed', label: 'Confirmed' },
              { id: 'completed', label: 'Completed' },
              { id: 'reviewed', label: 'Reviewed' },
            ]}
          />
        </Card>
      </section>
    </div>
  );
}
