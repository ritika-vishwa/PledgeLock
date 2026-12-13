import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Database,
  FileKey2,
  Layers,
  LockKeyhole,
  PackageCheck,
  Play,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { Button } from '../ui/button';
import { ScrollReveal } from './ScrollReveal';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const AUTO_CYCLE_MS = 5000;

export const WORKFLOW_STEPS = [
  {
    num: '01 / ISSUE',
    stageTag: 'CANONICAL SHA-256 MINT',
    title: 'Warehouse mints canonical e-NWR',
    desc: 'Canonical SHA-256 fingerprint computed over sorted receipt fields.',
    icon: Database,
  },
  {
    num: '02 / SIGN',
    stageTag: 'ED25519 CUSTODIAL SIGN',
    title: 'ed25519 custodial signature',
    desc: 'Signed with the warehouse private key for zero-trust verification.',
    icon: FileKey2,
  },
  {
    num: '03 / INTERLOCK',
    stageTag: 'E11000 PARTIAL INDEX',
    title: 'MongoDB partial unique index',
    desc: 'Blocks any second lender across requested, custody, verified, and active.',
    icon: LockKeyhole,
  },
  {
    num: '04 / PROVE',
    stageTag: 'PROOF PACK CLI EXPORT',
    title: 'Offline Proof Pack export',
    desc: 'Download JSON bundle and verify via node verify-proofpack.js.',
    icon: PackageCheck,
  },
] as const;

function StageSimulation({ stepIdx }: { stepIdx: number }) {
  const reducedMotion = useReducedMotion();

  if (stepIdx === 0) {
    const fields = [
      { key: '"commodity"', val: '"Basmati Rice"' },
      { key: '"quantityMT"', val: '500' },
      { key: '"receiptNumber"', val: '"WR-1042"' },
      { key: '"warehouseId"', val: '"WH-KNL-04"' },
    ];
    return (
      <div className="w-full max-w-lg space-y-4 text-left">
        <div className="border border-line bg-surface p-4 font-mono text-[11px]">
          <div className="mb-2 flex items-center justify-between text-[9px] text-subtle">
            <span>CANONICAL JSON PAYLOAD (SORTED KEYS)</span>
            <span className="text-accent">UTF-8 BYTES</span>
          </div>
          <div className="space-y-1 text-ink">
            <div className="text-dim">{'{'}</div>
            {fields.map((f, idx) => (
              <motion.div
                key={f.key}
                initial={reducedMotion ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.06, ease: ARCH_EASE }}
                className="flex justify-between pl-4"
              >
                <span className="text-accent">{f.key}:</span>
                <span>{f.val}</span>
              </motion.div>
            ))}
            <div className="text-dim">{'}'}</div>
          </div>
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.24, ease: ARCH_EASE }}
          className="border border-accent/35 bg-accent/[0.08] p-3 font-mono text-[10px]"
        >
          <div className="flex items-center justify-between text-[9px] text-accent">
            <span>SHA-256 FINGERPRINT STREAM</span>
            <span>GENESIS ANCHORED ✓</span>
          </div>
          <div className="mt-1.5 truncate text-ink">
            a80799cfaae08d26384ce458658b3e6e25c986e2a8c9ebe8682e9a9d6f7bcf1e
          </div>
        </motion.div>
      </div>
    );
  }

  if (stepIdx === 1) {
    return (
      <div className="w-full max-w-lg space-y-4 text-left font-mono">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: ARCH_EASE }}
          className="flex items-center justify-between border border-accent/35 bg-surface p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center border border-accent/40 bg-accent/10 text-accent">
              <FileKey2 className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[9px] tracking-[0.08em] text-subtle">ED25519 KEYPAIR</div>
              <div className="text-xs font-semibold text-ink">WH-KNL-04 CUSTODY KEY</div>
            </div>
          </div>
          <span className="border border-accent/40 bg-accent/10 px-2 py-0.5 text-[9px] text-accent">
            SIGNED ✓
          </span>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1, ease: ARCH_EASE }}
          className="border border-line bg-surface p-4 text-[10px]"
        >
          <div className="text-[9px] text-subtle">DETACHED SIGNATURE (BASE64)</div>
          <div className="mt-1.5 break-all text-accent">
            mQENBF8kL9wBCADs7xN0v3hY4K2fP9rW8sZ1eT6aH2cB0xM4yL...f8Q9==
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[9px] text-dim">
            <span>PUBLIC KEY ATTACHED TO PROOF PACK</span>
            <span className="text-accent">CRYPTO.VERIFY() READY</span>
          </div>
        </motion.div>
      </div>
    );
  }

  if (stepIdx === 2) {
    return (
      <div className="w-full max-w-lg space-y-3 text-left font-mono text-[10px]">
        <div className="border border-line bg-surface px-3.5 py-2 text-[9px] text-subtle">
          MONGODB UNIQUE INDEX GATE //{' '}
          <span className="text-ink">receiptFingerprint_1 (partial)</span>
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.32, ease: ARCH_EASE }}
          className="flex items-center justify-between border border-accent/45 bg-accent/[0.08] p-3.5"
        >
          <div>
            <div className="text-[9px] text-accent">REQUEST A · STATE BANK OF INDIA</div>
            <div className="mt-0.5 text-xs font-semibold text-ink">
              WR-1042 · ₹1,25,00,000
            </div>
          </div>
          <span className="inline-flex items-center gap-1 border border-accent/40 bg-accent/15 px-2 py-0.5 text-[9px] font-semibold text-accent">
            <Check className="h-3 w-3" /> 201 LOCKED
          </span>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, x: -16 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: [0, 8, -4, 0] }}
          transition={{ duration: 0.42, delay: 0.16, ease: ARCH_EASE }}
          className="flex items-center justify-between border border-[#EF4444]/50 bg-[#EF4444]/[0.10] p-3.5"
        >
          <div>
            <div className="text-[9px] text-[#EF4444]">REQUEST B · HDFC BANK (COMPETING)</div>
            <div className="mt-0.5 text-xs font-semibold text-ink">
              WR-1042 · ₹1,10,00,000
            </div>
          </div>
          <span className="inline-flex items-center gap-1 border border-[#EF4444]/50 bg-[#EF4444]/15 px-2 py-0.5 text-[9px] font-semibold text-[#EF4444]">
            <ShieldAlert className="h-3 w-3" /> 409 E11000 BLOCKED
          </span>
        </motion.div>
      </div>
    );
  }

  const cliLines = [
    '$ node verify-proofpack.js proofpack-WR-1042.json',
    '[PASS] SIGNATURE VALID (Ed25519 public key verified)',
    '[PASS] FINGERPRINT MATCHES canonical receipt bytes',
    '[PASS] CHAIN INTACT (4 / 4 hash-linked custody blocks)',
  ];

  return (
    <div className="w-full max-w-lg border border-line bg-surface p-4 text-left font-mono text-[10px]">
      <div className="mb-3 flex items-center justify-between border-b border-line pb-2 text-[9px] text-subtle">
        <span className="inline-flex items-center gap-1.5 text-ink">
          <Terminal className="h-3 w-3 text-accent" /> OFFLINE CLI VERIFIER
        </span>
        <span className="text-accent">EXIT CODE 0</span>
      </div>
      <div className="space-y-2">
        {cliLines.map((line, i) => (
          <motion.div
            key={line}
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.08, ease: ARCH_EASE }}
            className={i === 0 ? 'text-dim' : 'text-accent'}
          >
            {line}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function MotionShowcaseSection({ demoTarget }: { demoTarget: string }) {
  const reducedMotion = useReducedMotion();
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewMode, setViewMode] = useState<'video' | 'interactive'>('video');

  useEffect(() => {
    if (paused || reducedMotion || viewMode === 'video') return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, AUTO_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, viewMode]);

  const activeStep = WORKFLOW_STEPS[activeStepIdx];

  return (
    <section
      id="walkthrough"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.4, ease: ARCH_EASE }}
        className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
            <span className="h-px w-4 bg-accent" />
            INTERACTIVE PRODUCT PREVIEW
          </div>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
            Watch the registry in motion<span className="text-accent">.</span>
          </h2>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-dim">
          End-to-end Maker → Warehouse → 4-Eyes Checker workflow with cryptographic Proof Pack
          verification.
        </p>
      </motion.div>

      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        {/* Left 16:9 Demo Video Preview Container with live mini-simulations */}
        <ScrollReveal
          direction="left"
          delay={0.04}
          className="relative border border-line-strong bg-surface lg:col-span-7"
        >
          <div className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t border-l border-accent" />
          <div className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r border-b border-accent" />

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 font-mono text-[9px] text-subtle">
            <div className="flex items-center gap-2 text-ink">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              <span>DEMO VIDEO CONTAINER · 16:9</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('video')}
                className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[9px] font-semibold tracking-[0.06em] transition-colors ${
                  viewMode === 'video'
                    ? 'border-accent/60 bg-accent/15 text-accent'
                    : 'border-line bg-panel text-dim hover:border-line-strong hover:text-ink'
                }`}
              >
                <Play className="h-2.5 w-2.5" />
                WATCH DEMO
              </button>
              <button
                type="button"
                onClick={() => setViewMode('interactive')}
                className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[9px] font-semibold tracking-[0.06em] transition-colors ${
                  viewMode === 'interactive'
                    ? 'border-accent/60 bg-accent/15 text-accent'
                    : 'border-line bg-panel text-dim hover:border-line-strong hover:text-ink'
                }`}
              >
                <Layers className="h-2.5 w-2.5" />
                INTERACTIVE STEPS
              </button>
            </div>
          </div>

          <div className="relative flex min-h-[340px] w-full flex-col justify-between overflow-hidden bg-code lg:aspect-video">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(var(--pl-line) 1px, transparent 1px), linear-gradient(90deg, var(--pl-line) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                {viewMode === 'video' ? (
                  <motion.div
                    key="demo-mp4"
                    initial={reducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reducedMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.25, ease: ARCH_EASE }}
                    className="flex h-full w-full items-center justify-center bg-[#09090B]"
                  >
                    <video
                      src="/pledgelock-demo.mp4"
                      autoPlay={!reducedMotion}
                      loop
                      muted
                      playsInline
                      controls
                      preload="metadata"
                      aria-label="PledgeLock end-to-end walkthrough demo"
                      className="h-full w-full object-contain"
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key={activeStep.num}
                    initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: ARCH_EASE }}
                    className="flex w-full justify-center p-6"
                  >
                    <StageSimulation stepIdx={activeStepIdx} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pinned bottom CTA inside preview container */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/95 px-5 py-3.5">
              <span className="font-mono text-[9px] tracking-[0.06em] text-subtle">
                {viewMode === 'video'
                  ? 'RECORDED DEMO WALKTHROUGH · CLICK ANY STEP ON RIGHT FOR LIVE SIM'
                  : `${paused ? 'PAUSED ON HOVER' : 'AUTO-CYCLING EVERY 5S'} · STEP 0${activeStepIdx + 1} / 04 · ${activeStep.stageTag}`}
              </span>
              <Link to={demoTarget}>
                <Button size="sm">
                  Launch Interactive Demo <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </ScrollReveal>

        {/* Right 4-Step Interactive Workflow Panel */}
        <ScrollReveal
          direction="right"
          delay={0.14}
          className="grid grid-cols-1 divide-y divide-line border border-line bg-surface lg:col-span-5"
        >
          {WORKFLOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = viewMode === 'interactive' && idx === activeStepIdx;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  setActiveStepIdx(idx);
                  setViewMode('interactive');
                }}
                className={`relative flex flex-col justify-center overflow-hidden p-5 text-left transition-all duration-300 ${
                  isActive
                    ? 'bg-accent/[0.06] opacity-100'
                    : viewMode === 'video'
                      ? 'opacity-85 hover:bg-panel/40 hover:opacity-100'
                      : 'opacity-50 hover:bg-panel/40 hover:opacity-80'
                }`}
              >
                {isActive && (
                  <span className="absolute inset-y-0 left-0 w-[2.5px] bg-accent" />
                )}

                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
                      isActive
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-accent/25 bg-accent/[0.08] text-accent'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-mono text-[9px] tracking-[0.08em] text-subtle">
                      {item.num}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-ink">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-dim">{item.desc}</p>
                  </div>
                </div>

                {/* Thin emerald auto-advance progress bar at bottom of active card */}
                {isActive && (
                  <div className="absolute inset-x-0 bottom-0 h-[2px] bg-line">
                    {paused || reducedMotion ? (
                      <div className="h-full w-full bg-accent/60" />
                    ) : (
                      <motion.div
                        key={`progress-${activeStepIdx}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: AUTO_CYCLE_MS / 1000, ease: 'linear' }}
                        className="h-full w-full origin-left bg-accent"
                      />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </ScrollReveal>
      </div>
    </section>
  );
}
