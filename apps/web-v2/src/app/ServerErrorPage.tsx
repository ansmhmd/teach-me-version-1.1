import { useI18n } from '@/shared/i18n';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/States';
import { usePageTitle } from './usePageTitle';

export function ServerErrorPage() {
  const { t } = useI18n();
  usePageTitle(t('common.serverErrorTitle'));
  return (
    <ErrorState
      message={t('common.serverErrorBody')}
      onRetry={() => window.location.reload()}
    />
  );
}

export function RouteErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container-page py-16">
      <Button onClick={reset}>Retry</Button>
    </div>
  );
}
