import { motion, useReducedMotion } from "framer-motion";

const SYSTEM_SPECS = [
  {
    key: "ENGINE",
    value: "MongoDB WiredTiger + Partial Unique Index",
  },
  {
    key: "CONCURRENCY",
    value: "Serializable Write Concern (w: majority)",
  },
  {
    key: "HASHING",
    value: "Deterministic Canonical JSON + SHA-256",
  },
  {
    key: "CHAIN_INTEGRITY",
    value: "Append-Only prevHash Linked Custody Log",
  },
  {
    key: "LATENCY_P99",
    value: "38ms Global Lock & Verification Roundtrip",
  },
] as const;

export function ArchitectureSection() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  return (
    <section
      id="architecture"
      className="relative max-w-7xl mx-auto px-6 py-24 md:py-32 border-t border-white/10"
    >
      <div className="space-y-3 mb-12">
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
          SYSTEM TOPOLOGY
        </div>
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.08]">
          <span className="text-white">Built for determinism. </span>
          <span className="text-[#E11D48]">Not promises.</span>
        </h2>
      </div>

      {/* Single bordered dark terminal panel split into 2 columns */}
      <div className="border border-white/10 bg-[#0E0E11] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        {/* Left column: Monospace key-value system specs */}
        <div className="lg:col-span-5 divide-y divide-white/10">
          <div className="px-6 py-4 bg-[#111114] flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-300">
              RUNTIME SPECIFICATION
            </span>
            <span className="font-mono text-[11px] text-[#E11D48]">
              ACTIVE
            </span>
          </div>

          {SYSTEM_SPECS.map((spec) => (
            <div
              key={spec.key}
              className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-500">
                {spec.key}
              </span>
              <span className="font-mono text-xs text-zinc-200 sm:text-right">
                {spec.value}
              </span>
            </div>
          ))}
        </div>

        {/* Right column: Inline SVG architectural flow diagram */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
              WRITE-PATH EXECUTION GRAPH
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              ZERO RACE CONDITIONS
            </span>
          </div>

          <div className="border border-white/10 bg-[#0B0B0D] p-4 sm:p-6">
            <svg
              viewBox="0 0 680 240"
              className="w-full h-auto"
              fill="none"
              role="img"
              aria-label="Architecture flow from Warehouse to SHA-256 Hasher to Unique Index Gate to Lender Registry"
            >
              {/* Subtle background grid lines */}
              <line x1="0" y1="120" x2="680" y2="120" stroke="#27272A" strokeWidth="1" strokeDasharray="3 4" />

              {/* Connector Lines */}
              <line x1="136" y1="120" x2="188" y2="120" stroke="#52525B" strokeWidth="1.2" />
              <line x1="318" y1="120" x2="370" y2="120" stroke="#52525B" strokeWidth="1.2" />
              <line x1="500" y1="120" x2="548" y2="120" stroke="#52525B" strokeWidth="1.2" />

              {/* Rejection branch from Unique Index Gate */}
              <path
                d="M435 162V206H548"
                stroke="#E11D48"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* Animated Pulse Dots along connectors */}
              {!prefersReducedMotion && (
                <>
                  <motion.circle
                    cy="120"
                    r="3"
                    fill="#FFFFFF"
                    initial={{ cx: 136 }}
                    animate={{ cx: [136, 188] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.circle
                    cy="120"
                    r="3"
                    fill="#FFFFFF"
                    initial={{ cx: 318 }}
                    animate={{ cx: [318, 370] }}
                    transition={{
                      duration: 1.4,
                      delay: 0.4,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                  <motion.circle
                    cy="120"
                    r="3"
                    fill="#E11D48"
                    initial={{ cx: 500 }}
                    animate={{ cx: [500, 548] }}
                    transition={{
                      duration: 1.4,
                      delay: 0.8,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                </>
              )}

              {/* Node 1: Warehouse */}
              <rect x="16" y="78" width="120" height="84" fill="#111114" stroke="#52525B" strokeWidth="1" />
              <text x="28" y="102" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono, monospace">
                01 / SOURCE
              </text>
              <text x="28" y="124" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                Warehouse
              </text>
              <text x="28" y="144" fill="#A1A1AA" fontSize="9" fontFamily="JetBrains Mono, monospace">
                Receipt JSON
              </text>

              {/* Node 2: SHA-256 Hasher */}
              <rect x="188" y="78" width="130" height="84" fill="#111114" stroke="#FFFFFF" strokeWidth="1" />
              <text x="200" y="102" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono, monospace">
                02 / INTEGRITY
              </text>
              <text x="200" y="124" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                SHA-256 Hasher
              </text>
              <text x="200" y="144" fill="#A1A1AA" fontSize="9" fontFamily="JetBrains Mono, monospace">
                Canonical Seal
              </text>

              {/* Node 3: Unique Index Gate */}
              <rect x="370" y="78" width="130" height="84" fill="#111114" stroke="#E11D48" strokeWidth="1.2" />
              <text x="382" y="102" fill="#E11D48" fontSize="9" fontFamily="JetBrains Mono, monospace">
                03 / LOCK GATE
              </text>
              <text x="382" y="124" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                Unique Index
              </text>
              <text x="382" y="144" fill="#A1A1AA" fontSize="9" fontFamily="JetBrains Mono, monospace">
                activePledge: 1
              </text>

              {/* Node 4: Lender Registry */}
              <rect x="548" y="78" width="116" height="84" fill="#111114" stroke="#FFFFFF" strokeWidth="1" />
              <text x="560" y="102" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono, monospace">
                04 / LEDGER
              </text>
              <text x="560" y="124" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">
                Lender Registry
              </text>
              <text x="560" y="144" fill="#A1A1AA" fontSize="9" fontFamily="JetBrains Mono, monospace">
                200 LOCKED
              </text>

              {/* Duplicate rejection pill */}
              <rect x="548" y="188" width="116" height="36" fill="#180A0E" stroke="#E11D48" strokeWidth="1" />
              <text x="562" y="210" fill="#E11D48" fontSize="10" fontFamily="JetBrains Mono, monospace">
                409 CONFLICT
              </text>
            </svg>
          </div>

          <p className="font-mono text-xs text-zinc-400 leading-relaxed">
            Because uniqueness is enforced at the database index layer rather
            than application memory, distributed API replicas cannot race past
            an active collateral lock.
          </p>
        </div>
      </div>
    </section>
  );
}
