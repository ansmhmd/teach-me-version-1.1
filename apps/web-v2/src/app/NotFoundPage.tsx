import { Link } from 'react-router-dom';
import { useI18n } from '@/shared/i18n';
import { buttonClasses } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/States';
import { usePageTitle } from './usePageTitle';

export function NotFoundPage() {
  const { t } = useI18n();
  usePageTitle(t('common.notFoundTitle'));
  return (
    <EmptyState
      title={t('common.notFoundTitle')}
      body={t('common.notFoundBody')}
      action={
        <Link to="/" className={buttonClasses('primary')}>
          {t('action.backHome')}
        </Link>
      }
    />
  );
}
