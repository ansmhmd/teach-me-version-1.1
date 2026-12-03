import { Tray, WarningCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { useI18n } from '@/shared/i18n';

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="surface-card flex flex-col items-center gap-3 p-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-muted">
        <Tray aria-hidden="true" weight="regular" className="size-5" />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-prose text-sm text-muted">{body}</p>
      {action}
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="surface-card flex flex-col items-start gap-3 p-6">
      <div className="flex items-center gap-2 text-danger">
        <WarningCircle aria-hidden="true" weight="fill" className="size-5" />
        <h2 className="text-lg font-semibold">{t('common.errorTitle')}</h2>
      </div>
      <p className="max-w-prose text-sm text-muted">{message ?? t('common.errorBody')}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>{t('action.retry')}</Button>}
    </div>
  );
}
