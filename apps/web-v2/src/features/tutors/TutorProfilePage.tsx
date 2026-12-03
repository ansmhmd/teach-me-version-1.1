import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { Check, Star } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useI18n, type MessageKey } from '@/shared/i18n';
import { buttonClasses } from '@/shared/ui/Button';
import { Badge, VerifiedBadge } from '@/shared/ui/Badge';
import { Card, Skeleton } from '@/shared/ui/Card';
import { EmptyState, ErrorState } from '@/shared/ui/States';
import { formatDate, formatDzd } from '@/shared/lib/format';
import { usePageTitle } from '@/app/usePageTitle';
import { getTutorProfile } from './api';
import { subjects } from './types';

export function TutorProfilePage() {
  const { id = '' } = useParams();
  const { t, lang } = useI18n();
  usePageTitle(t('tutor.title'));

  const query = useQuery({
    queryKey: ['tutor', id],
    queryFn: ({ signal }) => getTutorProfile(id, signal),
  });

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (query.isError) return <ErrorState onRetry={() => void query.refetch()} />;

  const tutor = query.data;
  if (!tutor) {
    return (
      <EmptyState
        title={t('tutor.notFoundTitle')}
        body={t('tutor.notFoundBody')}
        action={<Link to="/tutors" className={buttonClasses('primary')}>{t('action.browseTutors')}</Link>}
      />
    );
  }

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-lg font-semibold text-accent"
          >
            {tutor.initials}
          </span>
          <div>
            <h1 className="text-3xl font-extrabold">{tutor.name}</h1>
            <p className="mt-1 text-sm text-muted">{tutor.city} · {tutor.languages.join(' / ')}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone={tutor.tier === 'professional' ? 'professional' : 'community'}>
                {t(tutor.tier === 'professional' ? 'common.professional' : 'common.community')}
              </Badge>
              {tutor.verification === 'verified' && <VerifiedBadge label={t('common.verified')} />}
              {tutor.verification === 'pending' && <Badge tone="warning">{t('tutor.pending')}</Badge>}
              {tutor.verification === 'unverified' && <Badge tone="danger">{t('tutor.unverified')}</Badge>}
            </div>
          </div>
        </div>
        <p className="flex items-center gap-2 text-lg" aria-label={t('common.rating')}>
          <Star aria-hidden="true" weight="fill" className="size-5 text-warning" />
          <span className="font-mono font-semibold">{tutor.rating.toFixed(1)}</span>
          <span className="text-sm text-muted">· {tutor.lessonCount} {t('common.lessons')}</span>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-xl font-semibold">{t('tutor.aboutTitle')}</h2>
            <p className="mt-3 text-muted">{tutor.bio}</p>
            <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={t('tutor.subjectLabel')}>
              {tutor.subjects.map((slug) => {
                const entry = subjects.find((item) => item.slug === slug);
                return (
                  <li key={slug}>
                    <Badge>{entry ? t(entry.labelKey as MessageKey) : slug}</Badge>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <h2 className="text-xl font-semibold">{t('tutor.criteriaTitle')}</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {tutor.criteria.map((key) => (
                <li key={key} className="flex items-start gap-2 text-sm">
                  <Check aria-hidden="true" weight="bold" className="mt-0.5 size-4 shrink-0 text-accent" />
                  <span>{t(key as MessageKey)}</span>
                </li>
              ))}
            </ul>
            {tutor.verification !== 'verified' && (
              <p className="mt-4 rounded-sm bg-surface-2 p-3 text-sm text-muted">
                {t(tutor.verification === 'pending' ? 'tutor.pending' : 'tutor.unverified')}
              </p>
            )}
          </Card>

          <section aria-labelledby="reviews-title">
            <h2 id="reviews-title" className="text-xl font-semibold">{t('tutor.reviewsTitle')}</h2>
            <ul className="mt-4 flex flex-col gap-4">
              {tutor.reviews.map((review) => (
                <li key={review.id}>
                  <Card>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{review.author}</p>
                      <p className="font-mono text-xs text-muted">{formatDate(review.date, lang)}</p>
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                      <span className="font-mono" aria-label={t('common.rating')}>
                        {review.rating}/5
                      </span>
                      <span>·</span>
                      <span>{t('tutor.reviewLessons', { count: review.lessonCount })}</span>
                      <span>·</span>
                      <span>{t(review.subject as MessageKey)}</span>
                    </p>
                    <p className="mt-3 text-sm font-medium text-accent">
                      {t('tutor.reviewOutcome', {
                        outcome: t(review.outcomeKey as MessageKey),
                      })}
                    </p>
                    <p className="mt-2 text-sm text-muted">{review.comment}</p>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside aria-label={t('tutor.bookTitle')} className="h-fit lg:sticky lg:top-6">
          <Card className="bg-surface-2">
            <h2 className="text-lg font-semibold">{t('tutor.bookTitle')}</h2>
            <p className="mt-3 font-mono text-2xl font-semibold">
              {formatDzd(tutor.priceMinor, lang)}
              <span className="font-sans text-sm font-normal text-muted"> {t('common.perHour')}</span>
            </p>
            <p className="mt-3 text-sm text-muted">{t('tutor.bookBody')}</p>
            <button
              type="button"
              onClick={() => toast.info(t('content.accountBody'))}
              className={`${buttonClasses('primary', 'lg')} mt-5 w-full`}
            >
              {t('action.bookLesson')}
            </button>
          </Card>
        </aside>
      </div>
    </article>
  );
}
