import { cn } from '../../lib/design';

export function LtvBar({
  value,
  limit = 75,
  showLabel = true,
}: {
  value: number;
  limit?: number;
  showLabel?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const color =
    value > limit
      ? 'bg-[#f43f5e]'
      : value >= limit - 10
        ? 'bg-[#f59e0b]'
        : 'bg-accent';

  return (
    <div className="flex items-center gap-3">
      <div className="relative h-1.5 flex-1 overflow-hidden bg-ink/[0.10]">
        <div className={cn('h-full transition-all', color)} style={{ width: `${clamped}%` }} />
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-ink/70"
          style={{ left: `${Math.min(100, limit)}%` }}
          title={`Policy limit ${limit}%`}
        />
      </div>
      {showLabel && (
        <span
          className={cn(
            'w-10 text-right font-mono text-[11px] font-semibold tabular-nums',
            value > limit
              ? 'text-[#f43f5e]'
              : value >= limit - 10
                ? 'text-[#d97706] dark:text-[#f59e0b]'
                : 'text-ink',
          )}
        >
          {value}%
        </span>
      )}
    </div>
  );
}
