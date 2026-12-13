import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, RotateCcw, Terminal } from 'lucide-react';
import { ScrollReveal, ScrollScaleFrame } from './ScrollReveal';

const COMMAND_TEXT = '$ pledgelock verify --receipt WR-1042 --strict';

interface TerminalLine {
  text: string;
  tone: 'muted' | 'normal' | 'emerald';
  delayMs: number;
}

const OUTPUT_LINES: readonly TerminalLine[] = [
  {
    text: '[INFO] Fetching canonical payload from registry...',
    tone: 'muted',
    delayMs: 260,
  },
  {
    text: '[HASH] SHA-256: 9f86d081884c7d659a2feaa0c55ad015... MATCH',
    tone: 'normal',
    delayMs: 560,
  },
  {
    text: '[INDEX] Checking partialUniqueIndex(receiptId, status: "ACTIVE")...',
    tone: 'muted',
    delayMs: 880,
  },
  {
    text: '✔ VERIFIED: Single active lien confirmed. Zero double-pledge conflicts.',
    tone: 'emerald',
    delayMs: 1240,
  },
];

export function LiveAuditTerminal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.35 });
  const reducedMotion = useReducedMotion();

  const [runId, setRunId] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [visibleOutputs, setVisibleOutputs] = useState(0);
  const [finished, setFinished] = useState(false);

  const startSequence = useCallback(() => {
    setTypedChars(0);
    setVisibleOutputs(0);
    setFinished(false);
    setRunId((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!inView && runId === 0) return;

    if (reducedMotion) {
      setTypedChars(COMMAND_TEXT.length);
      setVisibleOutputs(OUTPUT_LINES.length);
      setFinished(true);
      return;
    }

    const timers: number[] = [];
    let currentChar = 0;

    const typeInterval = window.setInterval(() => {
      currentChar += 1;
      setTypedChars(currentChar);

      if (currentChar >= COMMAND_TEXT.length) {
        window.clearInterval(typeInterval);

        OUTPUT_LINES.forEach((line, idx) => {
          const t = window.setTimeout(() => {
            setVisibleOutputs(idx + 1);
            if (idx === OUTPUT_LINES.length - 1) {
              setFinished(true);
            }
          }, line.delayMs);
          timers.push(t);
        });
      }
    }, 25);

    return () => {
      window.clearInterval(typeInterval);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [inView, runId, reducedMotion]);

  const typedCommand = COMMAND_TEXT.slice(0, typedChars);

  return (
    <section
      id="live-audit-terminal"
      ref={sectionRef}
      aria-label="Live CLI Audit Verification"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <ScrollReveal>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              INDEPENDENT CLI VERIFICATION
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Trust mathematics<span className="text-accent">.</span> Not assurances.
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-dim">
            Every receipt bundle verifies offline against its canonical SHA-256 fingerprint and
            MongoDB partial unique index lock state.
          </p>
        </div>
      </ScrollReveal>

      <ScrollScaleFrame>
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden border border-line bg-code shadow-sm"
      >
        {/* Terminal Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-4 py-3 font-mono text-[11px]">
          <div className="flex items-center gap-3 text-subtle">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
              <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
              <span className="h-2.5 w-2.5 rounded-full bg-accent/70" />
            </span>
            <Terminal className="h-3.5 w-3.5 text-accent" />
            <span className="text-dim">pledgelock-cli — v1.0.4 — bash</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/docs"
              className="inline-flex items-center gap-1 border border-line bg-surface px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-dim transition-colors hover:border-accent hover:text-accent"
            >
              API SPEC <ArrowUpRight className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={startSequence}
              className="inline-flex items-center gap-1.5 border border-line bg-surface px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <RotateCcw className="h-3 w-3" />
              RE-RUN CHECK
            </button>
          </div>
        </div>

        {/* Terminal Body (fixed min-height prevents layout shift during typing) */}
        <div className="min-h-[228px] space-y-2.5 p-6 font-mono text-xs leading-relaxed sm:p-8 sm:text-[13px]">
          <div className="flex items-center font-semibold text-ink">
            <span>{typedCommand}</span>
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-4 w-2 animate-pulse bg-accent"
            />
          </div>

          <div className="space-y-2 pt-2">
            {OUTPUT_LINES.slice(0, visibleOutputs).map((line) => (
              <div
                key={line.text}
                className={
                  line.tone === 'emerald'
                    ? 'border-l-2 border-accent bg-accent/10 px-3 py-2 font-semibold text-accent'
                    : line.tone === 'muted'
                      ? 'text-subtle'
                      : 'text-dim'
                }
              >
                {line.text}
              </div>
            ))}
          </div>

          {finished && (
            <div className="pt-3 text-[10px] tracking-[0.08em] text-subtle">
              EXIT STATUS 0 · VERIFIED IN 14ms · CRYPTOGRAPHIC PROOF COMPLETE
            </div>
          )}
        </div>
      </motion.div>
      </ScrollScaleFrame>
    </section>
  );
}
