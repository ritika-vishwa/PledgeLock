import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  eyebrow = 'WORKSPACE / CONSOLE',
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <div className="mb-3 flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent uppercase">
          <span className="h-px w-4 bg-accent" />
          {eyebrow}
        </div>
        <h1 className="text-3xl font-semibold tracking-[-0.045em] text-ink sm:text-4xl">
          {title}
          <span className="text-accent">.</span>
        </h1>
        {description && (
          <p className="mt-2.5 text-xs leading-relaxed text-dim">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
