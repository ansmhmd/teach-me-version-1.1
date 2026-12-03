import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useI18n, type MessageKey } from '@/shared/i18n';
import { Button } from '@/shared/ui/Button';
import { Skeleton } from '@/shared/ui/Card';
import { EmptyState, ErrorState } from '@/shared/ui/States';
import { usePageTitle } from '@/app/usePageTitle';
import { searchTutors } from './api';
import { TutorCard } from './TutorCard';
import { levels, subjects, tutorLevels, tutorTiers, type TutorFilters } from './types';

function readFilters(params: URLSearchParams): TutorFilters {
  const level = params.get('level');
  const tier = params.get('tier');
  return {
    q: params.get('q') ?? '',
    subject: params.get('subject') ?? '',
    level: level && (tutorLevels as readonly string[]).includes(level) ? (level as TutorFilters['level']) : '',
    tier: tier && (tutorTiers as readonly string[]).includes(tier) ? (tier as TutorFilters['tier']) : '',
  };
}

function selectClass(): string {
  return 'min-h-11 rounded-md border border-border bg-surface px-3 text-sm';
}

export function TutorListPage() {
  const { t } = useI18n();
  usePageTitle(t('tutor.title'));
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);

  const update = (key: keyof TutorFilters, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const query = useQuery({
    queryKey: ['tutors', filters],
    queryFn: ({ signal }) => searchTutors(filters, signal),
  });

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-extrabold md:text-4xl">{t('tutor.title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('tutor.subtitle')}</p>
      </header>

      <section aria-label={t('tutor.filters')} className="surface-card p-4 md:p-5">
        <div className="grid gap-4 md:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('tutor.searchLabel')}
            <input
              type="search"
              value={filters.q}
              onChange={(event) => update('q', event.target.value)}
              placeholder={t('tutor.searchPlaceholder')}
              className={selectClass()}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('tutor.subjectLabel')}
            <select
              value={filters.subject}
              onChange={(event) => update('subject', event.target.value)}
              className={selectClass()}
            >
              <option value="">{t('tutor.allSubjects')}</option>
              {subjects.map((subject) => (
                <option key={subject.slug} value={subject.slug}>
                  {t(subject.labelKey as MessageKey)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('tutor.levelLabel')}
            <select
              value={filters.level}
              onChange={(event) => update('level', event.target.value)}
              className={selectClass()}
            >
              <option value="">{t('tutor.allLevels')}</option>
              {levels.map((level) => (
                <option key={level.value} value={level.value}>
                  {t(level.labelKey as MessageKey)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('tutor.tierLabel')}
            <select
              value={filters.tier}
              onChange={(event) => update('tier', event.target.value)}
              className={selectClass()}
            >
              <option value="">{t('tutor.allTiers')}</option>
              <option value="professional">{t('common.professional')}</option>
              <option value="community">{t('common.community')}</option>
            </select>
          </label>
        </div>
        {Object.values(filters).some(Boolean) && (
          <div className="mt-4">
            <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              {t('action.clearFilters')}
            </Button>
          </div>
        )}
      </section>

      {query.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} className="h-72" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState
          title={t('tutor.noResultsTitle')}
          body={t('tutor.noResultsBody')}
          action={
            <Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              {t('action.clearFilters')}
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-sm font-medium text-muted" aria-live="polite">
            {t('tutor.results', { count: query.data.length })}
          </p>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {query.data.map((tutor) => (
              <li key={tutor.id} className="flex">
                <TutorCard tutor={tutor} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
