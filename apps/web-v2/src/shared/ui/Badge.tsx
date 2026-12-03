import { SealCheck } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

type Tone = 'verified' | 'neutral' | 'professional' | 'community' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
  verified: 'bg-accent-soft text-accent',
  neutral: 'bg-surface-2 text-muted',
  professional: 'bg-surface-2 text-text',
  community: 'bg-surface-2 text-muted',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
};

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function VerifiedBadge({ label }: { label: string }) {
  return (
    <Badge tone="verified" icon={<SealCheck aria-hidden="true" weight="fill" className="size-3.5" />}>
      {label}
    </Badge>
  );
}
