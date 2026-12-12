import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="overflow-hidden border border-line bg-code">
      <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-subtle">
          {language}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[10px] text-dim hover:text-ink"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-accent" />
              COPIED
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              COPY
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-ink">
        <code>{code}</code>
      </pre>
    </div>
  );
}
