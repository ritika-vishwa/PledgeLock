import { cn } from '../../lib/design';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-none bg-ink/[0.06]', className)}
      aria-hidden="true"
    />
  );
}
