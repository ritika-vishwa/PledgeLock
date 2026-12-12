import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center border border-line bg-code px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center border border-line-strong bg-panel text-subtle">
        <Icon className="h-6 w-6" />
      </div>
      <div className="mt-4 font-mono text-[9px] tracking-[0.1em] text-subtle uppercase">
        NO RECORDS
      </div>
      <h3 className="mt-1.5 text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-dim">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
