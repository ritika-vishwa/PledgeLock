import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface WalkthroughStep {
  index: string;
  title: string;
  eyebrow: string;
  description: string;
  specLabel: string;
}

const STEPS: readonly WalkthroughStep[] = [
  {
    index: "01",
    title: "Receipt Ingestion & Fingerprinting",
    eyebrow: "CANONICAL SHA-256 SEAL",
    description:
      "Every physical warehouse receipt is normalized into canonical JSON—commodity grade, silo coordinates, tonnage, and issuer signature—and hashed into a deterministic SHA-256 digest before entering storage.",
    specLabel: "HASH: SHA-256",
  },
  {
    index: "02",
    title: "Atomic Pledge Locking",
    eyebrow: "PARTIAL UNIQUE INDEX CONSTRAINT",
    description:
      "When a lender finances a receipt, PledgeLock writes an active pledge record guarded by a MongoDB partial unique index (`activePledge: true`). Lock acquisition completes atomically in under 50ms.",
    specLabel: "LOCK: ATOMIC",
  },
  {
    index: "03",
    title: "Double-Pledge Interception",
    eyebrow: "409 CONFLICT ENFORCEMENT",
    description:
      "If a borrower submits the same receipt to a second institution, the storage engine rejects the duplicate key immediately with HTTP 409 Conflict and emits real-time conflict telemetry.",
    specLabel: "GUARD: 409 BLOCK",
  },
  {
    index: "04",
    title: "Hash-Linked Custody & Release",
    eyebrow: "IMMUTABLE TRANSITION LEDGER",
    description:
      "Every custody transition—issuance, pledge lock, partial repayment, and final lien release—links cryptographically to the previous event hash, producing a verifiable proof chain.",
    specLabel: "CHAIN: VERIFIED",
  },
] as const;

function StepMockup({ stepIndex }: { stepIndex: number }) {
  if (stepIndex === 0) {
    return (
      <div className="space-y-5 font-mono text-xs">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span className="text-zinc-400 uppercase tracking-[0.14em]">
            INGESTION PIPELINE
          </span>
          <span className="text-white border border-white/15 px-2 py-0.5">
            VALIDATED
          </span>
        </div>

        <div className="border border-white/10 bg-[#0B0B0D] p-4 space-y-2">
          <div className="text-zinc-500">// CANONICAL PAYLOAD</div>
          <div className="text-zinc-300">receipt_id: &quot;WR-2026-8841-GRN&quot;</div>
          <div className="text-zinc-300">facility: &quot;ROTTERDAM_BERTH_12&quot;</div>
          <div className="text-zinc-300">asset: &quot;LME_ALUMINUM_INGOT · 450 MT&quot;</div>
          <div className="text-zinc-300">serial_batch: &quot;AL-9920-441&quot;</div>
        </div>

        <div className="border border-white/10 bg-[#0B0B0D] p-4 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">COMPUTED DIGEST</span>
            <span className="text-[#E11D48]">256-BIT SEAL</span>
          </div>
          <div className="text-white break-all leading-relaxed">
            e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
          </div>
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div className="space-y-5 font-mono text-xs">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span className="text-zinc-400 uppercase tracking-[0.14em]">
            MONGODB INDEX ENFORCEMENT
          </span>
          <span className="text-white border border-white/15 px-2 py-0.5">
            LOCK ACQUIRED · 18ms
          </span>
        </div>

        <div className="border border-white/10 bg-[#0B0B0D] p-4 space-y-1.5 text-zinc-300">
          <div className="text-zinc-500">// PARTIAL UNIQUE INDEX DEFINITION</div>
          <div>db.pledges.createIndex(</div>
          <div className="pl-4 text-white">{"{ receiptId: 1 },"}</div>
          <div className="pl-4">
            {"{ unique: true, partialFilterExpression: { activePledge: true } }"}
          </div>
          <div>)</div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="border border-white/10 bg-[#0B0B0D] p-3.5">
            <div className="text-zinc-500 text-[10px]">LIEN HOLDER</div>
            <div className="text-white mt-1">MERIDIAN_TRADE_BANK</div>
          </div>
          <div className="border border-white/10 bg-[#0B0B0D] p-3.5">
            <div className="text-zinc-500 text-[10px]">STATE FLAG</div>
            <div className="text-[#E11D48] mt-1">activePledge: true</div>
          </div>
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="space-y-5 font-mono text-xs">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span className="text-zinc-400 uppercase tracking-[0.14em]">
            COLLISION TELEMETRY STREAM
          </span>
          <span className="bg-[#E11D48] text-white px-2 py-0.5">
            HTTP 409 CONFLICT
          </span>
        </div>

        <div className="border border-[#E11D48]/60 bg-[#180A0E] p-4 space-y-2">
          <div className="text-[#E11D48] uppercase tracking-[0.14em]">
            DUPLICATE PLEDGE ATTEMPT BLOCKED
          </div>
          <div className="text-zinc-200">
            Requester: <span className="text-white">NORTHSTAR_CREDIT_CORP</span>
          </div>
          <div className="text-zinc-300">
            Target Receipt: <span className="text-white">WR-2026-8841-GRN</span>
          </div>
          <div className="text-zinc-400">
            Reason: Active lien held by MERIDIAN_TRADE_BANK since 08:14:19Z
          </div>
        </div>

        <div className="border border-white/10 bg-[#0B0B0D] p-3.5 flex items-center justify-between text-zinc-400">
          <span>COLLATERAL DOUBLE-EXPOSURE</span>
          <span className="text-white">$0.00 PERMITTED</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <span className="text-zinc-400 uppercase tracking-[0.14em]">
          CUSTODY HASH CHAIN
        </span>
        <span className="text-white border border-white/15 px-2 py-0.5">
          4 / 4 LINKS VERIFIED
        </span>
      </div>

      <div className="space-y-2.5">
        {[
          {
            seq: "01",
            event: "RECEIPT_MINTED",
            actor: "ROTTERDAM_BERTH_12",
            hash: "0x41a2...8c19",
            active: false,
          },
          {
            seq: "02",
            event: "PLEDGE_LOCKED",
            actor: "MERIDIAN_TRADE_BANK",
            hash: "0x89f0...22b4",
            active: false,
          },
          {
            seq: "03",
            event: "DUPLICATE_BLOCKED",
            actor: "NORTHSTAR_CREDIT_CORP",
            hash: "0x3c11...7e02",
            active: true,
          },
          {
            seq: "04",
            event: "LIEN_RELEASED",
            actor: "MERIDIAN_TRADE_BANK",
            hash: "0x9a04...51df",
            active: false,
          },
        ].map((item) => (
          <div
            key={item.seq}
            className={`border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
              item.active
                ? "border-[#E11D48]/60 bg-[#180A0E]"
                : "border-white/10 bg-[#0B0B0D]"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={item.active ? "text-[#E11D48]" : "text-zinc-500"}>
                #{item.seq}
              </span>
              <div>
                <div className="text-white">{item.event}</div>
                <div className="text-[11px] text-zinc-400">{item.actor}</div>
              </div>
            </div>
            <span className="text-[11px] text-zinc-400">{item.hash}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WalkthroughSection() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const blockRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const updateActiveByViewport = () => {
      const targetY = window.innerHeight * 0.42;
      let closestIdx = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      blockRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const distance = Math.abs(center - targetY);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIdx = idx;
        }
      });

      setActiveIndex(closestIdx);
    };

    updateActiveByViewport();
    window.addEventListener("scroll", updateActiveByViewport, { passive: true });
    window.addEventListener("resize", updateActiveByViewport, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateActiveByViewport);
      window.removeEventListener("resize", updateActiveByViewport);
    };
  }, []);

  return (
    <section
      id="workflow"
      className="relative max-w-7xl mx-auto px-6 py-24 md:py-32 border-t border-white/10"
    >
      <div className="space-y-3 mb-16">
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
          LIFECYCLE PROTOCOL
        </div>
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.08]">
          <span className="text-white">Four steps. </span>
          <span className="text-[#E11D48]">One immutable ledger.</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left column (5 cols): 4 tall vertical feature blocks */}
        <div className="lg:col-span-5 space-y-12 lg:space-y-32 lg:pb-24">
          {STEPS.map((step, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={step.index}
                ref={(el) => {
                  blockRefs.current[idx] = el;
                }}
                onClick={() => setActiveIndex(idx)}
                className={`cursor-pointer border-l-2 pl-6 py-2 transition-all duration-300 ${
                  isActive
                    ? "opacity-100 border-[#E11D48]"
                    : "opacity-100 lg:opacity-25 border-white/10"
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-3">
                  <span
                    className={`font-mono text-sm font-medium transition-colors ${
                      isActive ? "text-[#E11D48]" : "text-zinc-500"
                    }`}
                  >
                    {step.index}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                    {step.eyebrow}
                  </span>
                </div>

                <h3 className="text-xl md:text-2xl font-semibold text-white tracking-tight mb-3">
                  {step.title}
                </h3>

                <p className="text-sm md:text-base text-zinc-400 leading-relaxed">
                  {step.description}
                </p>

                {/* Mobile-only inline preview card so stacked mobile layout stays complete */}
                <div className="mt-6 lg:hidden border border-white/10 bg-[#111114] p-5">
                  <StepMockup stepIndex={idx} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Right column (7 cols): Sticky dark-framed UI window */}
        <div className="hidden lg:block lg:col-span-7 lg:sticky lg:top-28">
          <div className="h-[520px] border border-white/10 bg-[#111114] flex flex-col">
            {/* Top Bar */}
            <div className="px-6 py-4 border-b border-white/10 bg-[#0E0E11] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 bg-[#E11D48]" />
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-300">
                  {STEPS[activeIndex].title}
                </span>
              </div>
              <span className="font-mono text-xs tracking-[0.16em] text-zinc-400">
                <span className="text-white">{STEPS[activeIndex].index}</span> / 04
              </span>
            </div>

            {/* Crossfade Content Window */}
            <div className="flex-1 p-6 overflow-hidden flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24 }}
                  className="h-full flex flex-col justify-center"
                >
                  <StepMockup stepIndex={activeIndex} />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer telemetry line */}
            <div className="px-6 py-3 border-t border-white/10 bg-[#0E0E11] flex items-center justify-between font-mono text-[11px] text-zinc-500">
              <span>{STEPS[activeIndex].specLabel}</span>
              <span>PLEDGELOCK CORE v1.0</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
