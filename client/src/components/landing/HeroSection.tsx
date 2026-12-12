import { useState } from "react";
import { AlertTriangle, Check, Lock, Play, ShieldCheck } from "lucide-react";

interface HeroSectionProps {
  onLaunchRegistry: () => void;
  onWatchDemo: () => void;
}

export function HeroSection({
  onLaunchRegistry,
  onWatchDemo,
}: HeroSectionProps) {
  const [collisionSimulated, setCollisionSimulated] = useState(true);

  return (
    <section
      id="overview"
      className="relative max-w-7xl mx-auto px-6 pt-12 pb-20 lg:py-0"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:min-h-[88vh] items-center">
        {/* Left column: Value prop & CTAs */}
        <div className="lg:col-span-6 space-y-7">
          <div className="inline-flex items-center gap-2.5 border border-white/10 bg-[#111114] px-3 py-1.5">
            <span className="w-1.5 h-1.5 bg-[#E11D48]" />
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
              REAL-TIME COLLATERAL REGISTRY
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight leading-[1.08]">
            <span className="text-white block">Double-pledging is silent.</span>
            <span className="text-[#E11D48] block">Make it impossible.</span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
            Deterministic warehouse receipt locking backed by MongoDB partial
            unique indexes, SHA-256 payload fingerprinting, and hash-linked
            custody chains across every participating lender.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onLaunchRegistry}
              className="bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-medium px-6 py-3 rounded-sm transition-colors"
            >
              Open Live Registry
            </button>
            <button
              type="button"
              onClick={onWatchDemo}
              className="inline-flex items-center gap-2.5 border border-white/20 hover:border-white/40 bg-[#0B0B0D]/80 backdrop-blur-sm text-white font-mono text-xs uppercase tracking-[0.14em] px-5 py-3.5 rounded-sm transition-colors"
            >
              <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
              WATCH 30-SEC DEMO
            </button>
          </div>

          {/* 3 inline micro-callouts */}
          <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-zinc-400">
            <span className="text-zinc-300">Sub-50ms Lock</span>
            <span className="text-zinc-600" aria-hidden="true">
              •
            </span>
            <span className="text-zinc-300">SHA-256 Verified</span>
            <span className="text-zinc-600" aria-hidden="true">
              •
            </span>
            <span className="text-zinc-300">Zero Duplicate Liens</span>
          </div>
        </div>

        {/* Right column: Elevated Verification Console Preview */}
        <div className="lg:col-span-6">
          <div className="border border-white/10 bg-[#111114] hover:border-white/25 transition-colors">
            {/* Console Window Header */}
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 bg-[#0E0E11]">
              <div className="flex items-center gap-2.5">
                <Lock className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.5} />
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-300">
                  RECEIPT VERIFICATION CONSOLE
                </span>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                CLUSTER: US-EAST-1
              </span>
            </div>

            {/* Receipt Telemetry Body */}
            <div className="p-5 sm:p-6 space-y-5">
              {/* Primary Receipt Row */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/10">
                <div className="space-y-1">
                  <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                    WAREHOUSE RECEIPT ID
                  </div>
                  <div className="font-mono text-lg text-white font-medium">
                    WR-2026-8841-GRN
                  </div>
                  <div className="font-mono text-xs text-zinc-400">
                    SILO-04 · HARD RED WINTER WHEAT · 12,400 MT
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 border border-white/15 bg-[#0B0B0D] px-3 py-1.5">
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-white"
                    strokeWidth={1.5}
                  />
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-white">
                    LOCKED — UNIQUE INDEX ACTIVE
                  </span>
                </div>
              </div>

              {/* SHA-256 Digest */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                    SHA-256 PAYLOAD FINGERPRINT
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-300">
                    <Check className="w-3 h-3 text-white" strokeWidth={1.5} />
                    INTEGRITY MATCH
                  </span>
                </div>
                <div className="border border-white/10 bg-[#0B0B0D] px-3.5 py-2.5 font-mono text-xs text-zinc-300 break-all">
                  9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
                </div>
              </div>

              {/* Active Lien Holder Metadata */}
              <div className="grid grid-cols-2 gap-4 border border-white/10 bg-[#0B0B0D] p-3.5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                    PRIMARY PLEDGEE
                  </div>
                  <div className="font-mono text-xs text-white mt-1">
                    BANK_ALPHA_NA
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                    INDEX CONSTRAINT
                  </div>
                  <div className="font-mono text-xs text-zinc-300 mt-1">
                    activePledge: true
                  </div>
                </div>
              </div>

              {/* Simulated Double-Pledge Alert */}
              {collisionSimulated ? (
                <div className="border border-[#E11D48]/60 bg-[#180A0E] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className="w-4 h-4 text-[#E11D48] shrink-0"
                        strokeWidth={1.5}
                      />
                      <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#E11D48] font-medium">
                        DOUBLE-PLEDGE INTERCEPTED · 409 CONFLICT
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">
                      14ms
                    </span>
                  </div>
                  <p className="font-mono text-xs text-zinc-300 leading-relaxed">
                    Lender <span className="text-white">APEX_COMMODITY_FIN</span>{" "}
                    attempted lien insertion on{" "}
                    <span className="text-white">WR-2026-8841-GRN</span>. Write
                    rejected at storage engine (`E11000 duplicate key`).
                  </p>
                </div>
              ) : (
                <div className="border border-white/10 bg-[#0B0B0D] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-300">
                      INDEX STANDBY · ZERO COMPETING WRITES
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      READY
                    </span>
                  </div>
                  <p className="font-mono text-xs text-zinc-400">
                    Receipt locked exclusively to{" "}
                    <span className="text-white">BANK_ALPHA_NA</span>. Any
                    competing pledge request returns HTTP 409 automatically.
                  </p>
                </div>
              )}

              {/* Interactive Console Footer */}
              <div className="pt-2 flex items-center justify-between gap-4 border-t border-white/10">
                <span className="font-mono text-[11px] text-zinc-500">
                  CHAIN HEAD: #04 · 0x7c1e...9a40
                </span>
                <button
                  type="button"
                  onClick={() => setCollisionSimulated((prev) => !prev)}
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-300 hover:text-white border border-white/15 hover:border-white/30 px-3 py-1.5 transition-colors"
                >
                  {collisionSimulated
                    ? "Clear Alert"
                    : "Simulate Double-Pledge"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
