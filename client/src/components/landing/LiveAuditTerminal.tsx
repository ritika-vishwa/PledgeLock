import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, RotateCcw, Terminal } from 'lucide-react';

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
      ref={sectionRef}
      aria-label="Live CLI Audit Verification"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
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

      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden border border-white/10 bg-[#09090B] shadow-2xl"
      >
        {/* Terminal Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#111114] px-4 py-3 font-mono text-[11px]">
          <div className="flex items-center gap-3 text-zinc-400">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]/60" />
            </span>
            <Terminal className="h-3.5 w-3.5 text-[#10B981]" />
            <span className="text-zinc-300">pledgelock-cli — v1.0.4 — bash</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/docs"
              className="inline-flex items-center gap-1 border border-white/10 bg-[#09090B] px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-zinc-400 transition-colors hover:border-[#10B981]/60 hover:text-[#10B981]"
            >
              API SPEC <ArrowUpRight className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={startSequence}
              className="inline-flex items-center gap-1.5 border border-white/10 bg-[#09090B] px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-zinc-300 transition-colors hover:border-[#10B981]/60 hover:text-[#10B981]"
            >
              <RotateCcw className="h-3 w-3" />
              RE-RUN CHECK
            </button>
          </div>
        </div>

        {/* Terminal Body (fixed min-height prevents layout shift during typing) */}
        <div className="min-h-[228px] space-y-2.5 p-6 font-mono text-xs leading-relaxed sm:p-8 sm:text-[13px]">
          <div className="flex items-center text-zinc-100">
            <span>{typedCommand}</span>
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-4 w-2 animate-pulse bg-[#10B981]"
            />
          </div>

          <div className="space-y-2 pt-2">
            {OUTPUT_LINES.slice(0, visibleOutputs).map((line) => (
              <div
                key={line.text}
                className={
                  line.tone === 'emerald'
                    ? 'border-l-2 border-[#10B981] bg-[#10B981]/10 px-3 py-2 font-semibold text-[#10B981]'
                    : line.tone === 'muted'
                      ? 'text-zinc-400'
                      : 'text-zinc-200'
                }
              >
                {line.text}
              </div>
            ))}
          </div>

          {finished && (
            <div className="pt-3 text-[10px] tracking-[0.08em] text-zinc-400">
              EXIT STATUS 0 · VERIFIED IN 14ms · CRYPTOGRAPHIC PROOF COMPLETE
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}
