import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function CodeBlock({
  language,
  code,
  sweepOnView = false,
}: {
  language: string;
  code: string;
  sweepOnView?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.4 });
  const reducedMotion = useReducedMotion();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden border bg-code transition-colors duration-300 ${
        copied ? 'border-accent' : 'border-line'
      }`}
    >
      <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-subtle">
          {language}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] transition-colors duration-200 ${
            copied
              ? 'border-accent/50 bg-accent/10 text-accent'
              : 'border-transparent text-dim hover:text-ink'
          }`}
        >
          {copied ? (
            <>
              <span>COPIED</span>
              <Check className="h-3 w-3 text-accent" />
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>COPY</span>
            </>
          )}
        </button>
      </div>

      <div className="relative overflow-hidden">
        {sweepOnView && inView && !reducedMotion && (
          <motion.div
            aria-hidden="true"
            initial={{ top: '-24%', opacity: 0.85 }}
            animate={{ top: '115%', opacity: 0 }}
            transition={{ duration: 0.6, ease: ARCH_EASE }}
            className="pointer-events-none absolute inset-x-0 z-10 h-8 border-y border-accent/40 bg-gradient-to-b from-accent/15 via-accent/10 to-transparent"
          />
        )}
        <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-ink">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
