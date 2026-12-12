import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";

export interface DemoSectionHandle {
  playFromStart: () => void;
}

interface Chapter {
  id: number;
  code: string;
  title: string;
  startSec: number;
  endSec: number;
  summary: string;
}

const CHAPTERS: readonly Chapter[] = [
  {
    id: 0,
    code: "01",
    title: "01 — Mint & Hash Receipt",
    startSec: 0,
    endSec: 10,
    summary:
      "Warehouse operator registers lot metadata. Canonical JSON is normalized and hashed into an immutable SHA-256 digest.",
  },
  {
    id: 1,
    code: "02",
    title: "02 — Block Duplicate Pledge",
    startSec: 10,
    endSec: 20,
    summary:
      "Lender A acquires the active lock. Lender B's concurrent pledge collides with the partial unique index and aborts with HTTP 409.",
  },
  {
    id: 2,
    code: "03",
    title: "03 — Verify Custody Chain",
    startSec: 20,
    endSec: 30,
    summary:
      "Every state change—issue, lock, release—appends a prevHash-linked event record for deterministic audit verification.",
  },
] as const;

const TOTAL_SECONDS = 30;

function formatClock(sec: number): string {
  const whole = Math.min(TOTAL_SECONDS, Math.max(0, Math.floor(sec)));
  return `00:${whole.toString().padStart(2, "0")}`;
}

export const DemoSection = forwardRef<DemoSectionHandle>(
  function DemoSection(_props, ref) {
    const [elapsed, setElapsed] = useState<number>(0);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);

    useImperativeHandle(ref, () => ({
      playFromStart: () => {
        setElapsed(0);
        setIsPlaying(true);
      },
    }));

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.2;
        if (next >= TOTAL_SECONDS) {
          setIsPlaying(false);
          return TOTAL_SECONDS;
        }
        return next;
      });
    }, 200);

    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const activeChapterIndex =
    elapsed < 10 ? 0 : elapsed < 20 ? 1 : 2;
  const activeChapter = CHAPTERS[activeChapterIndex];
  const progressPercent = (elapsed / TOTAL_SECONDS) * 100;

  const selectChapter = (chapter: Chapter) => {
    setElapsed(chapter.startSec);
    setIsPlaying(true);
  };

  const togglePlayback = () => {
    if (elapsed >= TOTAL_SECONDS) {
      setElapsed(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  return (
    <section id="demo" className="relative max-w-7xl mx-auto px-6 py-24 md:py-32">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="space-y-3">
          <div className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
            INTERACTIVE WALKTHROUGH
          </div>
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.08]">
            <span className="text-white">Thirty seconds. </span>
            <span className="text-[#E11D48]">Zero ambiguity.</span>
          </h2>
        </div>
        <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
          Inspect the exact sequence from receipt ingestion to atomic lock
          enforcement—no slide deck abstractions.
        </p>
      </div>

      {/* 16:9 Interactive Demo Frame */}
      <div className="border border-white/10 bg-[#111114]">
        {/* Top Control Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#0E0E11] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={isPlaying ? "Pause demo" : "Play demo"}
              className="inline-flex items-center gap-2 border border-white/15 hover:border-white/30 bg-[#111114] px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-white transition-colors"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" strokeWidth={1.5} />
                  PAUSE
                </>
              ) : elapsed >= TOTAL_SECONDS ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                  REPLAY
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
                  PLAY
                </>
              )}
            </button>
            <span className="font-mono text-xs text-zinc-400">
              CH {activeChapter.code} / 03
            </span>
          </div>

          <div className="font-mono text-xs text-zinc-400">
            <span className="text-white">{formatClock(elapsed)}</span> / 00:30
          </div>
        </div>

        {/* 16:9 Viewport Stage */}
        <div className="relative aspect-[16/10] sm:aspect-video w-full bg-[#0B0B0D] overflow-hidden p-5 sm:p-10 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            {activeChapterIndex === 0 && (
              <motion.div
                key="chapter-0"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="h-full flex flex-col justify-between gap-6"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E11D48]">
                      STEP 01 · DETERMINISTIC CANONICALIZATION
                    </div>
                    <div className="font-mono text-sm sm:text-base text-white mt-1">
                      POST /api/v1/receipts/register
                    </div>
                  </div>
                  <span className="font-mono text-xs border border-white/15 px-2.5 py-1 text-zinc-300">
                    201 CREATED
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-auto">
                  <div className="border border-white/10 bg-[#111114] p-4 font-mono text-xs space-y-1.5">
                    <div className="text-zinc-500 uppercase tracking-[0.14em] mb-2">
                      RAW WAREHOUSE PAYLOAD
                    </div>
                    <div className="text-zinc-300">
                      {"{"} &quot;receiptId&quot;: &quot;WR-2026-8841-GRN&quot;,
                    </div>
                    <div className="text-zinc-300 pl-3">
                      &quot;warehouse&quot;: &quot;GRAIN_TERMINAL_04&quot;,
                    </div>
                    <div className="text-zinc-300 pl-3">
                      &quot;commodity&quot;: &quot;HRW_WHEAT&quot;,
                    </div>
                    <div className="text-zinc-300 pl-3">
                      &quot;netMetricTons&quot;: 12400,
                    </div>
                    <div className="text-zinc-300 pl-3">
                      &quot;issuedAt&quot;: &quot;2026-12-12T08:14:00Z&quot; {"}"}
                    </div>
                  </div>

                  <div className="border border-white/10 bg-[#111114] p-4 font-mono text-xs flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-zinc-500 uppercase tracking-[0.14em] mb-2">
                        GENERATED SHA-256 FINGERPRINT
                      </div>
                      <div className="border border-white/10 bg-[#0B0B0D] p-3 text-white break-all leading-relaxed">
                        9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>CUSTODY_STATE: UNENCUMBERED</span>
                      <span className="text-white">HASH_SEALED</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeChapterIndex === 1 && (
              <motion.div
                key="chapter-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="h-full flex flex-col justify-between gap-6"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E11D48]">
                      STEP 02 · PARTIAL UNIQUE INDEX CONTENTION
                    </div>
                    <div className="font-mono text-sm sm:text-base text-white mt-1">
                      CONCURRENT PLEDGE WRITE RACE (BANK_ALPHA vs APEX_FIN)
                    </div>
                  </div>
                  <span className="font-mono text-xs border border-[#E11D48] text-[#E11D48] px-2.5 py-1">
                    409 CONFLICT
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-auto">
                  <div className="border border-white/20 bg-[#111114] p-4 font-mono text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-medium">
                        TX_01 · BANK_ALPHA_NA
                      </span>
                      <span className="border border-white/20 px-2 py-0.5 text-white">
                        200 LOCKED
                      </span>
                    </div>
                    <div className="text-zinc-400">
                      Index key acquired: <span className="text-white">WR-2026-8841-GRN</span>
                    </div>
                    <div className="text-zinc-500">
                      {"{ receiptId: 'WR-2026-8841-GRN', activePledge: true }"}
                    </div>
                  </div>

                  <div className="border border-[#E11D48]/60 bg-[#180A0E] p-4 font-mono text-xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-medium">
                        TX_02 · APEX_COMMODITY_FIN
                      </span>
                      <span className="bg-[#E11D48] text-white px-2 py-0.5">
                        409 REJECTED
                      </span>
                    </div>
                    <div className="text-zinc-300">
                      MongoServerError: E11000 duplicate key error collection:
                      pledges index: uniq_active_receipt_pledge
                    </div>
                    <div className="text-[#E11D48]">
                      ALERT DISPATCHED TO COMPLIANCE TELEMETRY
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeChapterIndex === 2 && (
              <motion.div
                key="chapter-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="h-full flex flex-col justify-between gap-6"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E11D48]">
                      STEP 03 · HASH-LINKED CUSTODY AUDIT
                    </div>
                    <div className="font-mono text-sm sm:text-base text-white mt-1">
                      GET /api/v1/receipts/WR-2026-8841-GRN/chain
                    </div>
                  </div>
                  <span className="font-mono text-xs border border-white/15 px-2.5 py-1 text-white">
                    CHAIN_VALID: TRUE
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-auto font-mono text-xs">
                  <div className="border border-white/10 bg-[#111114] p-4 space-y-2">
                    <div className="text-zinc-500">BLK #01 · ISSUED</div>
                    <div className="text-white">GRAIN_TERMINAL_04</div>
                    <div className="text-[11px] text-zinc-400">
                      prev: 0x0000...0000
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      hash: 0x41a2...8c19
                    </div>
                  </div>

                  <div className="border border-white/25 bg-[#111114] p-4 space-y-2">
                    <div className="text-[#E11D48]">BLK #02 · LOCKED</div>
                    <div className="text-white">BANK_ALPHA_NA</div>
                    <div className="text-[11px] text-zinc-400">
                      prev: 0x41a2...8c19
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      hash: 0x89f0...22b4
                    </div>
                  </div>

                  <div className="border border-white/10 bg-[#111114] p-4 space-y-2">
                    <div className="text-zinc-400">BLK #03 · VERIFIED</div>
                    <div className="text-white">AUDIT_PROOF_EXPORT</div>
                    <div className="text-[11px] text-zinc-400">
                      prev: 0x89f0...22b4
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      hash: 0x7c1e...9a40
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Caption inside stage */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-zinc-400">
              {activeChapter.summary}
            </p>
            <span className="font-mono text-[11px] text-zinc-500 shrink-0">
              DETERMINISTIC ENGINE · ZERO OFF-CHAIN STATE
            </span>
          </div>
        </div>

        {/* Playback Progress Bar */}
        <div className="w-full h-1 bg-white/10">
          <div
            className="h-full bg-[#E11D48] transition-[width] duration-150 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* 3 Synchronized Chapter Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10 border-t border-white/10">
          {CHAPTERS.map((chapter, idx) => {
            const isActive = idx === activeChapterIndex;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => selectChapter(chapter)}
                className={`text-left px-5 py-4 transition-colors ${
                  isActive
                    ? "bg-[#16161B] text-white"
                    : "bg-[#111114] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs uppercase tracking-[0.14em]">
                    {chapter.title}
                  </span>
                  <span
                    className={`w-2 h-2 ${
                      isActive ? "bg-[#E11D48]" : "bg-zinc-700"
                    }`}
                  />
                </div>
                <div className="font-mono text-[11px] text-zinc-500 mt-1.5">
                  {formatClock(chapter.startSec)} – {formatClock(chapter.endSec)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
    );
  }
);
