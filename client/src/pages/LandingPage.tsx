import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  FileKey2,
  GitCommitHorizontal,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { AboutRoadmapSection } from '../components/landing/AboutRoadmapSection';
import { ApiPreviewSection } from '../components/landing/ApiPreviewSection';
import { ArchitectureCardsGrid } from '../components/landing/ArchitectureCards';
import { AuditMarquee } from '../components/landing/AuditMarquee';
import { ComparisonSlider } from '../components/landing/ComparisonSlider';
import { FaqSection } from '../components/landing/FaqSection';
import { FooterSection } from '../components/landing/FooterSection';
import { HeroHashCard } from '../components/landing/HeroHashCard';
import { HorizontalScrollTrack } from '../components/landing/HorizontalScrollTrack';
import { LiveAuditTerminal } from '../components/landing/LiveAuditTerminal';
import { MotionShowcaseSection } from '../components/landing/MotionShowcaseSection';
import { ScrollLitHeadline } from '../components/landing/ScrollLitHeadline';
import { ScrollTelemetry } from '../components/landing/ScrollTelemetry';
import { SmoothScroll } from '../components/landing/SmoothScroll';
import { SponsorStackSection } from '../components/landing/SponsorStackSection';
import { StakeholderTabs } from '../components/landing/StakeholderTabs';
import { ThreatModelGrid } from '../components/landing/ThreatModelGrid';
import { BrandLogo } from '../components/shared/BrandLogo';
import { CodeBlock } from '../components/shared/CodeBlock';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { Button } from '../components/ui/button';
import { roleHomePath, useAuth } from '../lib/auth';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const UNIQUE_INDEX_CODE = `pledgeSchema.index(
  { receiptFingerprint: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["requested", "custody_confirmed", "verified", "active"] },
    },
  }
);`;

const TRUST_BADGES = [
  { label: 'ed25519-signed receipts', icon: FileKey2 },
  { label: 'SHA-256 chain', icon: GitCommitHorizontal },
  { label: 'Offline-capable', icon: WifiOff },
  { label: 'Proof Pack export', icon: PackageCheck },
  { label: 'Zero external dependencies', icon: ShieldCheck },
] as const;

function AnimatedStatNumber({
  target,
  prefix = '',
  suffix = '',
  formatComma = false,
}: {
  target: number;
  prefix?: string;
  suffix?: string;
  formatComma?: boolean;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (!inView || reducedMotion) {
      if (inView) setDisplay(target);
      return;
    }

    let rafId = 0;
    const duration = 600;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(target * eased));
      if (elapsed < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, reducedMotion, target]);

  const formatted = formatComma ? display.toLocaleString('en-IN') : String(display);
  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  const statsRef = useRef<HTMLElement | null>(null);
  const statsInView = useInView(statsRef, { once: true, amount: 0.4 });
  const [showSchema, setShowSchema] = useState(false);
  const demoTarget = user ? roleHomePath(user.role) : '/login';

  return (
    <SmoothScroll>
      <div id="top" className="relative z-10 flex min-h-screen flex-col text-ink">
        <ScrollTelemetry />
        {/* Row 1: Institutional Header */}
        <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-5 lg:px-8">
            <div className="flex items-center gap-7">
              <Link to="/" aria-label="PledgeLock home">
                <BrandLogo showSub />
              </Link>

              <div className="hidden items-center gap-4 font-mono text-[9px] tracking-[0.07em] text-subtle xl:flex">
                <span className="flex items-center gap-1.5">
                  <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  SHA-256 LOCKED
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  PARTIAL UNIQUE INDEX
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  ZERO DOUBLE-PLEDGE
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  AUDIT READY
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 md:gap-4">
              <nav
                aria-label="Primary navigation"
                className="hidden items-center gap-6 text-xs font-semibold text-dim md:flex"
              >
                <a href="#walkthrough" className="transition-colors hover:text-ink">
                  Product
                </a>
                <a href="#stakeholders" className="transition-colors hover:text-ink">
                  Workflows
                </a>
                <a href="#threat-model" className="transition-colors hover:text-ink">
                  Security
                </a>
                <a href="#sponsors" className="transition-colors hover:text-ink">
                  Sponsors
                </a>
                <Link to="/verify" className="transition-colors hover:text-ink">
                  Verify
                </Link>
                <Link to="/docs" className="transition-colors hover:text-ink">
                  API Docs
                </Link>
              </nav>
              <ThemeToggle />
              <Link to={demoTarget}>
                <Button size="sm">
                  Open Live Demo <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Row 2: Sub-Nav Strip */}
        <nav
          aria-label="Workspace quick navigation"
          className="border-b border-line bg-subnav/95 backdrop-blur-sm"
        >
          <div className="mx-auto flex h-[51px] w-[min(1380px,calc(100%-40px))] items-center justify-between lg:w-[min(1380px,calc(100%-96px))]">
            <div className="flex h-full items-stretch gap-7 overflow-x-auto">
              <Link
                to="/"
                className="flex items-center gap-2 border-b border-accent text-xs font-semibold whitespace-nowrap text-ink"
              >
                <span className="font-mono text-[9px] text-accent">01</span>
                Overview
              </Link>
              <Link
                to="/verify"
                className="flex items-center gap-2 border-b border-transparent text-xs font-semibold whitespace-nowrap text-dim transition-colors hover:text-ink"
              >
                <span className="font-mono text-[9px] text-subtle">02</span>
                Public Verify
              </Link>
              <Link
                to="/docs"
                className="flex items-center gap-2 border-b border-transparent text-xs font-semibold whitespace-nowrap text-dim transition-colors hover:text-ink"
              >
                <span className="font-mono text-[9px] text-subtle">03</span>
                API Docs
              </Link>
              <Link
                to={demoTarget}
                className="flex items-center gap-2 border-b border-transparent text-xs font-semibold whitespace-nowrap text-dim transition-colors hover:text-ink"
              >
                <span className="font-mono text-[9px] text-subtle">04</span>
                Console Login
              </Link>
            </div>

            <div className="hidden items-center gap-2 font-mono text-[9px] tracking-[0.07em] text-accent sm:flex">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              MONGODB INDEX ENFORCED
            </div>
          </div>
        </nav>

        <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'linear-gradient(var(--pl-line) 1px, transparent 1px), linear-gradient(90deg, var(--pl-line) 1px, transparent 1px)',
              backgroundSize: '54px 54px',
              maskImage: 'linear-gradient(to right, transparent, black 60%, transparent)',
            }}
          />

          <div className="relative mx-auto grid min-h-[540px] w-[min(1380px,calc(100%-40px))] grid-cols-1 items-center gap-12 pt-14 pb-20 lg:w-[min(1380px,calc(100%-96px))] lg:grid-cols-[1fr_560px] lg:gap-14">
            <div>
              {/* Staggered upward mask reveal (0.06s stagger) */}
              <div className="overflow-hidden">
                <motion.div
                  initial={reducedMotion ? false : { y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0, ease: ARCH_EASE }}
                  className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent"
                >
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                  THE COLLATERAL INTEGRITY LAYER
                  <span className="h-3 w-px bg-line-strong" />
                  MONGODB + ed25519
                </motion.div>
              </div>

              <div className="overflow-hidden">
                <motion.h1
                  initial={reducedMotion ? false : { y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.06, ease: ARCH_EASE }}
                  className="mt-6 text-[44px] leading-[1.06] font-semibold tracking-[-0.055em] text-ink sm:text-[64px]"
                >
                  Collateral moves fast.
                  <br />
                  <span className="text-dim">Fraud shouldn&apos;t.</span>
                </motion.h1>
              </div>

              <div className="overflow-hidden">
                <motion.p
                  initial={reducedMotion ? false : { y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.12, ease: ARCH_EASE }}
                  className="mt-5 max-w-xl text-base leading-[1.7] text-dim"
                >
                  The second pledge cannot commit. PledgeLock is a warehouse-receipt collateral
                  registry enforced by a MongoDB partial unique index and canonical SHA-256
                  fingerprinting—not paperwork.
                </motion.p>
              </div>

              <div className="overflow-hidden">
                <motion.div
                  initial={reducedMotion ? false : { y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.45, delay: 0.18, ease: ARCH_EASE }}
                  className="mt-8 flex flex-wrap gap-3"
                >
                  <Link to={demoTarget}>
                    <Button size="lg">
                      Open live demo <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/docs">
                    <Button variant="secondary" size="lg">
                      Read the spec <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </motion.div>
              </div>

              <motion.div
                initial={reducedMotion ? false : { y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.24, ease: ARCH_EASE }}
                className="mt-10 flex items-center gap-2 font-mono text-[9px] tracking-[0.07em] text-subtle"
              >
                <ShieldCheck className="h-4 w-4 text-accent" />
                <span>ONE RECEIPT. ONE ACTIVE LIEN. HASH-LINKED CUSTODY CHAIN INCLUDED.</span>
              </motion.div>

              <a
                href="#walkthrough"
                className="mt-8 hidden w-fit items-center gap-3.5 font-mono text-[9px] text-accent transition-opacity hover:opacity-80 lg:flex"
              >
                [ 01 — 04 ] <span className="text-subtle">SCROLL TO EXPLORE</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Right Interactive Live Verification & Tamper Card */}
            <HeroHashCard />
          </div>
        </section>

        {/* Stats Strip with top 1px emerald glow sweep + count-up */}
        <section ref={statsRef} className="relative overflow-hidden border-y border-line bg-surface/95">
          {statsInView && !reducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ x: '-45%', opacity: 0.9 }}
              animate={{ x: '130%', opacity: 0 }}
              transition={{ duration: 0.6, ease: ARCH_EASE }}
              className="pointer-events-none absolute top-0 left-0 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-accent to-transparent"
            />
          )}

          <div className="mx-auto grid w-[min(1380px,calc(100%-40px))] grid-cols-1 divide-y divide-line lg:w-[min(1380px,calc(100%-96px))] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="py-7 sm:pr-8">
              <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
                <AnimatedStatNumber target={5600} prefix="₹" suffix=" cr" formatComma />
              </div>
              <div className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
                NSEL 2013 warehouse receipt collapse
              </div>
            </div>
            <div className="py-7 sm:px-8">
              <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
                <AnimatedStatNumber target={4} prefix="$" suffix="B" />
              </div>
              <div className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
                Qingdao 2014 duplicate pledge scandal
              </div>
            </div>
            <div className="py-7 sm:pl-8">
              <div className="font-mono text-3xl font-semibold text-accent tabular-nums">
                <AnimatedStatNumber target={13} suffix=" years" />
              </div>
              <div className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
                Without an engine-level fix until PledgeLock
              </div>
            </div>
          </div>
        </section>

        {/* Interactive "Watch the Registry in Motion" Section */}
        <MotionShowcaseSection demoTarget={demoTarget} />

        {/* Vertical-to-Horizontal Scroll-Slide Showcase */}
        <HorizontalScrollTrack />

        {/* Interactive Before vs. After Drag Slider */}
        <ComparisonSlider />

        {/* Live CLI Audit Verification Terminal */}
        <LiveAuditTerminal />

        {/* Trust Band */}
        <section className="border-y border-line bg-surface/95">
          <div className="mx-auto flex min-h-[82px] w-[min(1380px,calc(100%-40px))] flex-wrap items-center justify-between gap-5 py-5 lg:w-[min(1380px,calc(100%-96px))]">
            <span className="max-w-[165px] font-mono text-[9px] leading-[1.7] text-subtle">
              ENFORCED BY CODE, <strong className="block text-ink">NOT PAPERWORK</strong>
            </span>
            {TRUST_BADGES.map((badge, idx) => {
              const Icon = badge.icon;
              return (
                <motion.span
                  key={badge.label}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.3, delay: idx * 0.05, ease: ARCH_EASE }}
                  className="flex items-center gap-2 text-[11px] font-semibold text-ink"
                >
                  <Icon className="h-4 w-4 text-accent" /> {badge.label}
                </motion.span>
              );
            })}
          </div>
        </section>

        {/* 3-Column Capabilities Grid + Mechanism */}
        <section
          id="architecture"
          className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: ARCH_EASE }}
            className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
          >
            <div>
              <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                <span className="h-px w-4 bg-accent" />
                THE PLEDGELOCK ARCHITECTURE
              </div>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] text-ink">
                Confidence, built into
                <br />
                every transaction<span className="text-accent">.</span>
              </h2>
            </div>
            <p className="max-w-xs text-xs leading-[1.7] text-dim">
              Two deterministic fraud gates plus an immutable custody ledger protect commodity
              lenders from double-pledging and receipt alteration.
            </p>
          </motion.div>

          <ArchitectureCardsGrid />

          {/* Mechanism Block — Business-first with 1-click schema reveal & /docs link */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: ARCH_EASE }}
            className="mt-6 border border-line bg-surface p-6"
          >
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="font-mono text-[9px] tracking-[0.1em] text-accent">
                  THE MECHANISM
                </div>
                <ScrollLitHeadline text="Enforcement is five lines of schema. Everything else is product." />
                <p className="mt-2 text-xs leading-relaxed text-dim">
                  One active lien per warehouse receipt is guaranteed atomically at the database
                  layer—eliminating race conditions across banks without manual reconciliation.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowSchema((prev) => !prev)}
                  className="inline-flex items-center gap-2 border border-line-strong bg-panel px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.06em] text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  {showSchema ? 'HIDE 5-LINE SCHEMA' : 'VIEW 5-LINE SCHEMA'}
                </button>
                <Link to="/docs">
                  <Button variant="secondary" size="sm">
                    Open API Docs <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {showSchema && (
              <div className="mt-5 border-t border-line pt-5">
                <CodeBlock language="typescript" code={UNIQUE_INDEX_CODE} sweepOnView />
              </div>
            )}
          </motion.div>
        </section>

        {/* Bottom Emerald CTA */}
        <section className="mx-auto w-[min(1380px,calc(100%-40px))] pb-14 lg:w-[min(1380px,calc(100%-96px))]">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: ARCH_EASE }}
            className="flex flex-col items-start justify-between gap-5 border border-accent/25 bg-cta-bg p-8 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                <Sparkles className="h-3.5 w-3.5" /> READY FOR LIVE VERIFICATION
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
                Watch a pledge fail in 30 seconds.
              </h2>
              <p className="mt-1.5 text-xs text-dim">
                Enter as Lender, Warehouse, or Auditor — trigger E11000 double-pledge blocking and
                export a verifiable Proof Pack.
              </p>
            </div>
            <Link to={demoTarget}>
              <Button size="lg">
                Open live demo <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
        </section>

        {/* Role-Based Use Cases */}
        <StakeholderTabs />

        {/* Developer & API Integration Preview */}
        <ApiPreviewSection />

        {/* Security & Threat Model Grid */}
        <ThreatModelGrid />

        {/* Interactive Technical FAQ Accordion */}
        <FaqSection />

        {/* About, Mission & Product Roadmap */}
        <AboutRoadmapSection />

        {/* Unified 4-Sponsor Showcase + ArgosX Scan Slot */}
        <SponsorStackSection demoTarget={demoTarget} />

        {/* Live Registry Event Ticker */}
        <AuditMarquee />
        </main>

        {/* Pre-Footer Conversion Banner & Architectural Footer */}
        <FooterSection demoTarget={demoTarget} />
      </div>
    </SmoothScroll>
  );
}
