import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '../../lib/design';

interface HashDisplayProps {
  hash: string;
  truncate?: boolean;
  copy?: boolean;
  className?: string;
}

export function HashDisplay({
  hash,
  truncate = true,
  copy = true,
  className,
}: HashDisplayProps) {
  const [copied, setCopied] = useState(false);

  const display =
    truncate && hash.length > 24
      ? `${hash.slice(0, 12)}...${hash.slice(-8)}`
      : hash;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 border border-line bg-code px-2.5 py-1 font-mono text-[10px] text-ink',
        className,
      )}
      title={hash}
    >
      <span className="break-all">{display || '—'}</span>
      {copy && hash && (
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy hash to clipboard"
          className="shrink-0 p-0.5 text-subtle hover:text-accent"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-accent" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      )}
    </span>
  );
}
