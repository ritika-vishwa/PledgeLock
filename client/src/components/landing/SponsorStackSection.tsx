import { useEffect, useRef, useState, type ComponentType, type SVGProps } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUpRight, Terminal } from 'lucide-react';
import {
  AdaptionIcon,
  ArgosXIcon,
  FeatherlessIcon,
  GraphifyIcon,
  MongoDbIcon,
} from '../shared/SponsorIcons';
import { ScrollReveal } from './ScrollReveal';

interface SponsorCardItem {
  num: string;
  tag: string;
  name: string;
  role: string;
  badge: string;
  ctaLabel: string;
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  typingLine: string;
}

function SponsorCard({
  item,
  highlighted,
}: {
  item: SponsorCardItem;
  highlighted: boolean;
}) {
  const Icon = item.icon;

  return (
    <article
      className={`flex w-[320px] shrink-0 snap-start flex-col justify-between gap-6 border bg-surface p-6 transition-colors duration-300 sm:w-[390px] ${
        highlighted ? 'border-accent/60' : 'border-line hover:border-accent/40'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-9 w-9 items-center justify-center border border-accent/30 bg-accent/10 text-accent">
            <Icon className="h-4.5 w-4.5" />
          </span>
          <span className="font-mono text-[9px] font-semibold tracking-[0.08em] text-subtle">
            {item.num} / {item.tag}
          </span>
        </div>

        <h3 className="mt-5 text-lg font-semibold tracking-tight text-ink">{item.name}</h3>
        <p className="mt-2.5 text-xs leading-relaxed text-dim">{item.role}</p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-4 whitespace-nowrap">
        <span className="border border-line-strong bg-panel px-2.5 py-0.5 font-mono text-[9px] font-semibold text-subtle">
          {item.badge}
        </span>
        <Link
          to={item.to}
          className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-accent transition-opacity hover:opacity-80"
        >
          {item.ctaLabel}
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </article>
  );
}

export function SponsorStackSection({ demoTarget }: { demoTarget: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const mobileRef = useRef<HTMLDivElement | null>(null);
  const [maxShiftPx, setMaxShiftPx] = useState(640);
  const desktopInView = useInView(containerRef, { once: true, amount: 0.15 });
  const mobileInView = useInView(mobileRef, { once: true, amount: 0.2 });
  const isActive = desktopInView || mobileInView;
  const reducedMotion = useReducedMotion();

  const sponsors: readonly SponsorCardItem[] = [
    {
      num: '01',
      tag: 'DATABASE INTERLOCK',
      name: 'MongoDB Atlas',
      role: 'Enforces single-lien collateral integrity atomically via partial unique index E11000 on in-flight and active pledges.',
      badge: 'E11000 INDEX',
      ctaLabel: 'Test live lock',
      to: demoTarget,
      icon: MongoDbIcon,
      typingLine: 'MongoDB Atlas :: partialUniqueIndex(receiptFingerprint, E11000) ACTIVE',
    },
    {
      num: '02',
      tag: 'AI COMPLIANCE',
      name: 'Featherless AI',
      role: 'Runs serverless Qwen2.5-7B-Instruct inference to generate statutory 4-bullet WDRA incident briefs on blocked fraud events.',
      badge: 'QWEN2.5-7B LLM',
      ctaLabel: 'Open Audit Briefs',
      to: demoTarget,
      icon: FeatherlessIcon,
      typingLine: 'Featherless AI :: Qwen/Qwen2.5-7B-Instruct WDRA incident brief READY',
    },
    {
      num: '03',
      tag: 'SYNTHETIC DATASET',
      name: 'Adaption AI',
      role: 'Generated our 36-receipt pan-India agri-warehouse fraud suite (WR-2026-0001 to 0036) and risk distribution benchmarks.',
      badge: '36 INDIAN e-NWRs',
      ctaLabel: 'Inspect Registry',
      to: '/verify',
      icon: AdaptionIcon,
      typingLine: 'Adaption AI :: 36 pan-India e-NWRs across 7 states & 4 scenarios SEEDED',
    },
    {
      num: '04',
      tag: 'DEPLOYMENT AUDIT',
      name: 'ArgosX',
      role: 'Audited live production deployment security headers, WCAG AA color contrast ratios, semantic landmarks, and SEO metadata.',
      badge: 'SECURITY & A11Y',
      ctaLabel: 'Read API Spec',
      to: '/docs',
      icon: ArgosXIcon,
      typingLine: 'ArgosX :: CSP headers, WCAG AA contrast & landmark hierarchy VERIFIED',
    },
    {
      num: '05',
      tag: 'CODE ARCHITECTURE',
      name: 'Graphify',
      role: 'Traced full-stack call paths across client and server to verify SHA-256, E11000, and Proof Pack boundaries in our architecture map.',
      badge: '678-NODE GRAPH',
      ctaLabel: 'View Docs',
      to: '/docs',
      icon: GraphifyIcon,
      typingLine: 'Graphify :: 678-node semantic call-graph & flow traces MAPPED',
    },
  ];

  // Typing ticker cycling smoothly across the 5 sponsor capabilities
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    if (!isActive) return;

    const currentLine = sponsors[lineIndex].typingLine;
    if (reducedMotion) {
      setCharCount(currentLine.length);
      return;
    }

    if (charCount < currentLine.length) {
      const t = window.setTimeout(() => {
        setCharCount((c) => c + 1);
      }, 24);
      return () => window.clearTimeout(t);
    }

    const pause = window.setTimeout(() => {
      setCharCount(0);
      setLineIndex((idx) => (idx + 1) % sponsors.length);
    }, 1800);

    return () => window.clearTimeout(pause);
  }, [isActive, lineIndex, charCount, reducedMotion, sponsors.length]);

  const activeLineText = reducedMotion
    ? sponsors[0].typingLine
    : sponsors[lineIndex].typingLine.slice(0, charCount);

  // Measure exact horizontal overflow so the 5th card (Graphify) never clips on any viewport
  useEffect(() => {
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!viewportEl || !trackEl) return;

    const updateBounds = () => {
      const overflow = Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth);
      setMaxShiftPx(overflow);
    };

    updateBounds();
    const ro = new ResizeObserver(updateBounds);
    ro.observe(viewportEl);
    ro.observe(trackEl);
    window.addEventListener('resize', updateBounds);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, []);

  // Desktop vertical-to-horizontal scroll-slide animation
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });
  const rawX = useTransform(scrollYProgress, [0, 1], [0, -maxShiftPx]);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24 });

  const typingReadoutBar = (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-line bg-code px-4 py-2.5 font-mono text-[11px]">
      <div className="flex min-w-0 items-center gap-2.5">
        <Terminal className="h-3.5 w-3.5 shrink-0 text-accent" />
        <span className="shrink-0 text-subtle">$ stack --verify</span>
        <span className="truncate font-semibold text-ink">{activeLineText}</span>
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-1.5 shrink-0 animate-pulse bg-accent"
        />
      </div>
      <span className="font-mono text-[9px] font-semibold tracking-[0.08em] text-accent">
        {String(lineIndex + 1).padStart(2, '0')} / 05 ACTIVE
      </span>
    </div>
  );

  return (
    <section
      id="sponsors"
      aria-label="Sponsors and Infrastructure Integrations"
      className="border-t border-line/60"
    >
      {/* Desktop Sticky Vertical-to-Horizontal Scroll-Slide Track */}
      <div ref={containerRef} className="relative hidden lg:block lg:h-[220vh]">
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <div className="mx-auto w-[min(1380px,calc(100%-96px))]">
            <ScrollReveal>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                    <span className="h-px w-4 bg-accent" />
                    POWERED BY · 5 INFRASTRUCTURE &amp; HACKODISHA SPONSORS
                  </div>
                  <h2 className="mt-3 text-4xl font-semibold tracking-[-0.045em] text-ink">
                    Production stack.{' '}
                    <span className="text-accent">Built across five platforms.</span>
                  </h2>
                </div>
                <span className="font-mono text-[10px] tracking-[0.08em] text-subtle">
                  SCROLL TO SLIDE SPONSORS →
                </span>
              </div>

              {typingReadoutBar}
            </ScrollReveal>

            {/* Live horizontal emerald scroll-progress line */}
            <div className="mt-4 h-[1.5px] w-full bg-line">
              <motion.div
                style={{ scaleX: reducedMotion ? 1 : scrollYProgress }}
                className="h-full w-full origin-left bg-accent"
              />
            </div>
          </div>

          <div ref={viewportRef} className="mt-9 w-full overflow-hidden">
            <motion.div
              ref={trackRef}
              style={{ x: reducedMotion ? 0 : smoothX }}
              className="flex w-max gap-5 pr-16 pl-[max(48px,calc((100vw-1380px)/2+48px))] xl:pr-24 will-change-transform"
            >
              {sponsors.map((item, idx) => (
                <SponsorCard
                  key={item.name}
                  item={item}
                  highlighted={idx === lineIndex}
                />
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Clean Horizontal Swipeable Fallback */}
      <div
        ref={mobileRef}
        className="mx-auto w-[min(1380px,calc(100%-40px))] py-14 lg:hidden"
      >
        <ScrollReveal>
          <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
            <span className="h-px w-4 bg-accent" />
            POWERED BY · 5 SPONSORS
          </div>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.045em] text-ink">
            Production stack. <span className="text-accent">Built across five platforms.</span>
          </h2>

          {typingReadoutBar}
        </ScrollReveal>

        <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
          {sponsors.map((item, idx) => (
            <SponsorCard key={item.name} item={item} highlighted={idx === lineIndex} />
          ))}
        </div>
      </div>
    </section>
  );
}
