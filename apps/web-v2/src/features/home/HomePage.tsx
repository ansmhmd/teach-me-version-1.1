import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Quotes, SealCheck, ShieldCheck, Wallet } from '@phosphor-icons/react';
import { useI18n, type MessageKey } from '@/shared/i18n';
import { buttonClasses } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { usePageTitle } from '@/app/usePageTitle';

const trustItems: ReadonlyArray<{ icon: typeof ShieldCheck; title: MessageKey; body: MessageKey }> = [
  { icon: ShieldCheck, title: 'home.trust1Title', body: 'home.trust1Body' },
  { icon: Quotes, title: 'home.trust2Title', body: 'home.trust2Body' },
  { icon: Wallet, title: 'home.trust3Title', body: 'home.trust3Body' },
];

const steps: ReadonlyArray<{ title: MessageKey; body: MessageKey }> = [
  { title: 'home.step1Title', body: 'home.step1Body' },
  { title: 'home.step2Title', body: 'home.step2Body' },
  { title: 'home.step3Title', body: 'home.step3Body' },
];

const subjects: ReadonlyArray<{ slug: string; label: MessageKey }> = [
  { slug: 'math', label: 'subject.math' },
  { slug: 'cs', label: 'subject.cs' },
  { slug: 'physics', label: 'subject.physics' },
  { slug: 'french', label: 'subject.french' },
  { slug: 'english', label: 'subject.english' },
  { slug: 'arabic', label: 'subject.arabic' },
];

export function HomePage() {
  const { t } = useI18n();
  usePageTitle(t('brand.tagline'));

  return (
    <div className="flex flex-col gap-16 md:gap-24">
      <section className="grid items-start gap-10 py-4 lg:grid-cols-[1.2fr_0.8fr] lg:py-10">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-sm bg-accent-soft px-3 py-1 text-sm font-semibold text-accent">
            <SealCheck aria-hidden="true" weight="fill" className="size-4" />
            {t('brand.tagline')}
          </p>
          <h1 className="max-w-3xl text-4xl font-extrabold md:text-5xl">{t('home.heroTitle')}</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">{t('home.heroBody')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/tutors" className={buttonClasses('primary', 'lg')}>
              {t('action.browseTutors')}
              <ArrowRight aria-hidden="true" weight="bold" className="size-5 rtl:rotate-180" />
            </Link>
            <a href="#how" className={buttonClasses('secondary', 'lg')}>
              {t('action.howItWorks')}
            </a>
          </div>
        </div>

        <Card className="bg-surface-2" aria-label={t('home.trustTitle')}>
          <h2 className="text-lg font-semibold">{t('home.trustTitle')}</h2>
          <ul className="mt-5 flex flex-col gap-5">
            {trustItems.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3">
                <Icon aria-hidden="true" weight="regular" className="mt-0.5 size-5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold">{t(title)}</p>
                  <p className="text-sm text-muted">{t(body)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section id="how" aria-labelledby="how-title" className="scroll-mt-8">
        <h2 id="how-title" className="text-3xl font-bold">{t('home.howTitle')}</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="surface-card p-6">
              <span className="font-mono text-sm font-semibold text-accent">0{index + 1}</span>
              <h3 className="mt-3 text-lg font-semibold">{t(step.title)}</h3>
              <p className="mt-2 text-sm text-muted">{t(step.body)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="subjects-title">
        <h2 id="subjects-title" className="text-3xl font-bold">{t('home.subjectsTitle')}</h2>
        <p className="mt-2 max-w-2xl text-muted">{t('home.subjectsBody')}</p>
        <ul className="mt-6 flex flex-wrap gap-3">
          {subjects.map((subject) => (
            <li key={subject.slug}>
              <Link
                to={`/tutors?subject=${subject.slug}`}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold hover:border-accent hover:text-accent"
              >
                {t(subject.label)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CalendarCheck aria-hidden="true" weight="regular" className="size-6 text-accent" />
          <h2 className="mt-4 text-xl font-semibold">{t('home.guaranteeTitle')}</h2>
          <p className="mt-2 text-sm text-muted">{t('home.guaranteeBody')}</p>
        </Card>
        <Card>
          <Link to="/help" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent hover:underline">
            {t('action.applyTutor')}
            <ArrowRight aria-hidden="true" weight="bold" className="size-4 rtl:rotate-180" />
          </Link>
          <h2 className="mt-4 text-xl font-semibold">{t('home.tutorTitle')}</h2>
          <p className="mt-2 text-sm text-muted">{t('home.tutorBody')}</p>
        </Card>
      </section>
    </div>
  );
}
