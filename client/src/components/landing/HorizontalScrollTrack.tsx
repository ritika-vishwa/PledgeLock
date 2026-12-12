import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

interface GuaranteeCard {
  num: string;
  title: string;
  desc: string;
  spec: string;
}

const GUARANTEES: readonly GuaranteeCard[] = [
  {
    num: '01',
    title: 'Atomic Lien Locking',
    desc: 'MongoDB E11000 unique index enforcement at the database layer blocks competing encumbrances before writes commit.',
    spec: 'INDEX // PARTIAL_UNIQUE_E11000',
  },
  {
    num: '02',
    title: 'Deterministic Hashing',
    desc: 'Canonical JSON key-sorted serialization into immutable SHA-256 digests detects single-character payload alterations.',
    spec: 'DIGEST // SHA-256 CANONICAL',
  },
  {
    num: '03',
    title: 'Cryptographic Custody',
    desc: 'Every mint, pledge lock, conflict attempt, and lien release appends a hash-linked block to the receipt custody chain.',
    spec: 'LEDGER // PREVHASH -> HASH',
  },
  {
    num: '04',
    title: 'Conflict Telemetry',
    desc: 'Instant HTTP 409 Conflict alerts expose prior lender identity, pledge timestamp, and attempted principal metadata.',
    spec: 'TELEMETRY // HTTP 409 INTERLOCK',
  },
  {
    num: '05',
    title: 'Offline Proof Packs',
    desc: 'Self-contained JSON verification bundles packaged with Ed25519 signatures for zero-trust auditing outside the server.',
    spec: 'AUDIT // STANDALONE BUNDLE',
  },
];

function GuaranteeCardItem({ card }: { card: GuaranteeCard }) {
  return (
    <article className="flex w-[320px] shrink-0 snap-start flex-col justify-between border border-line bg-surface p-7 transition-colors duration-200 hover:border-accent/60 sm:w-[380px] lg:w-[420px]">
      <div>
        <div className="flex items-start justify-between">
          <span className="font-mono text-4xl font-semibold tracking-tighter text-subtle">
            {card.num}
          </span>
          <span className="font-mono text-[9px] tracking-[0.08em] text-accent">
            {card.spec}
          </span>
        </div>
        <h3 className="mt-8 text-lg font-semibold tracking-tight text-ink">
          {card.title}
        </h3>
        <p className="mt-2.5 text-xs leading-[1.7] text-dim">{card.desc}</p>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-line pt-4 font-mono text-[9px] tracking-[0.08em] text-subtle">
        <span>ENFORCED GUARANTEE</span>
        <span className="h-1.5 w-1.5 bg-accent" />
      </div>
    </article>
  );
}

export function HorizontalScrollTrack() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [maxShiftPx, setMaxShiftPx] = useState(820);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!viewportEl || !trackEl) return;

    const updateBounds = () => {
      setMaxShiftPx(Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth));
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

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const rawX = useTransform(scrollYProgress, [0, 1], [0, -maxShiftPx]);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24 });

  return (
    <section aria-label="Five System Primitives">
      {/* Desktop Sticky Vertical-to-Horizontal Scroll Track */}
      <div
        ref={containerRef}
        className="relative hidden lg:block lg:h-[280vh]"
      >
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <div className="mx-auto w-[min(1380px,calc(100%-96px))]">
            <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              SYSTEM PRIMITIVES
            </div>
            <div className="mt-3 flex items-end justify-between gap-6">
              <h2 className="text-4xl font-semibold tracking-[-0.045em] text-ink">
                Five guarantees.{' '}
                <span className="text-accent">Zero blind spots.</span>
              </h2>
              <span className="font-mono text-[10px] tracking-[0.08em] text-subtle">
                SCROLL TO SLIDE →
              </span>
            </div>

            {/* Live horizontal emerald scroll-progress line */}
            <div className="mt-6 h-[1.5px] w-full bg-line">
              <motion.div
                style={{ scaleX: reducedMotion ? 1 : scrollYProgress }}
                className="h-full w-full origin-left bg-accent"
              />
            </div>
          </div>

          <div ref={viewportRef} className="mt-10 w-full overflow-hidden">
            <motion.div
              ref={trackRef}
              style={{ x: reducedMotion ? 0 : smoothX }}
              className="flex w-max gap-6 pr-16 pl-[max(48px,calc((100vw-1380px)/2+48px))] xl:pr-24 will-change-transform"
            >
              {GUARANTEES.map((card) => (
                <GuaranteeCardItem key={card.num} card={card} />
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Clean Horizontal Swipeable Fallback */}
      <div className="mx-auto w-[min(1380px,calc(100%-40px))] py-14 lg:hidden">
        <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
          SYSTEM PRIMITIVES
        </div>
        <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.045em] text-ink">
          Five guarantees. <span className="text-accent">Zero blind spots.</span>
        </h2>
        <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
          {GUARANTEES.map((card) => (
            <GuaranteeCardItem key={card.num} card={card} />
          ))}
        </div>
      </div>
    </section>
  );
}
