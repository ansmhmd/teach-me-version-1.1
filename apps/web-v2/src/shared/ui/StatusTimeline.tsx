import { Check } from '@phosphor-icons/react';
import { cn } from '@/shared/lib/cn';

export type TimelineStep = { id: string; label: string };

export function StatusTimeline({ steps, current }: { steps: TimelineStep[]; current: number }) {
  return (
    <ol className="flex flex-col gap-0 sm:flex-row sm:items-start" aria-label="Status">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step.id}
            className={cn(
              'flex flex-1 items-start gap-3 pb-4 sm:flex-col sm:pb-0',
              'before:absolute before:h-full before:w-px before:bg-border',
            )}
            aria-current={active ? 'step' : undefined}
          >
            <span
              className={cn(
                'relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                done && 'border-accent bg-accent text-accent-fg',
                active && 'border-accent bg-surface text-accent',
                !done && !active && 'border-border bg-surface text-muted',
              )}
            >
              {done ? <Check aria-hidden="true" weight="bold" className="size-4" /> : index + 1}
            </span>
            <span className={cn('text-sm', active ? 'font-semibold text-text' : 'text-muted')}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
