import { STATUS_META, cn, type StatusTone } from '../../lib/design';

const TONE_CLASSES: Record<StatusTone, string> = {
  emerald: 'text-accent bg-accent/[0.10]',
  red: 'text-[#be123c] dark:text-[#fb7185] bg-[#f43f5e]/[0.12]',
  amber: 'text-[#b45309] dark:text-[#fbbf24] bg-[#f59e0b]/[0.14]',
  slate: 'text-dim bg-ink/[0.06]',
};

export function StatusChip({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const meta = STATUS_META[status] ?? {
    label: status.replace(/_/g, ' ').toUpperCase(),
    tone: 'slate' as StatusTone,
  };

  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 px-2 py-1 font-mono text-[9px] font-semibold tracking-[0.05em] whitespace-nowrap uppercase',
        TONE_CLASSES[meta.tone],
        className,
      )}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" />
      {meta.label}
    </span>
  );
}
