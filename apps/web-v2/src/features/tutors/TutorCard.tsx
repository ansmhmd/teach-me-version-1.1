import { Link } from 'react-router-dom';
import { Star } from '@phosphor-icons/react';
import { useI18n, type MessageKey } from '@/shared/i18n';
import { formatDzd } from '@/shared/lib/format';
import { buttonClasses } from '@/shared/ui/Button';
import { Badge, VerifiedBadge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { subjects, type TutorSummary } from './types';

export function TutorCard({ tutor }: { tutor: TutorSummary }) {
  const { t, lang } = useI18n();

  return (
    <Card className="flex flex-col gap-4" aria-label={tutor.name}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm font-semibold text-accent"
        >
          {tutor.initials}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">{tutor.name}</h2>
          <p className="text-sm text-muted">{tutor.city}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={tutor.tier === 'professional' ? 'professional' : 'community'}>
              {t(tutor.tier === 'professional' ? 'common.professional' : 'common.community')}
            </Badge>
            {tutor.verification === 'verified' ? (
              <VerifiedBadge label={t('common.verified')} />
            ) : tutor.verification === 'pending' ? (
              <Badge tone="warning">{t('tutor.pending')}</Badge>
            ) : (
              <Badge tone="neutral">{t('tutor.unverified')}</Badge>
            )}
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-1.5" aria-label={t('tutor.subjectLabel')}>
        {tutor.subjects.map((slug) => {
          const entry = subjects.find((item) => item.slug === slug);
          return (
            <li key={slug}>
              <Badge>{entry ? t(entry.labelKey as MessageKey) : slug}</Badge>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="flex items-center gap-1.5 text-sm" aria-label={t('common.rating')}>
          <Star aria-hidden="true" weight="fill" className="size-4 text-warning" />
          <span className="font-mono font-semibold">{tutor.rating.toFixed(1)}</span>
          <span className="text-muted">· {tutor.lessonCount} {t('common.lessons')}</span>
        </p>
        <p className="font-mono text-sm font-semibold">
          {formatDzd(tutor.priceMinor, lang)}
          <span className="font-sans font-normal text-muted"> {t('common.perHour')}</span>
        </p>
      </div>

      <Link
        to={`/tutors/${tutor.id}`}
        className={`${buttonClasses('secondary')} w-full`}
      >
        {t('action.viewProfile')}
      </Link>
    </Card>
  );
}
