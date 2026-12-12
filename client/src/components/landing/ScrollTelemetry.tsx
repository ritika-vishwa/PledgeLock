import { useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';

export function ScrollTelemetry() {
  const { scrollYProgress } = useScroll();
  const reducedMotion = useReducedMotion();
  const [percent, setPercent] = useState(0);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const next = Math.min(100, Math.max(0, Math.round(latest * 100)));
    setPercent(next);
  });

  const formatted = String(percent).padStart(2, '0');

  return (
    <aside
      aria-hidden="true"
      className="pointer-events-none fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 xl:flex"
    >
      <span className="font-mono text-[9px] tracking-[0.14em] text-subtle">DEPTH</span>
      <div className="h-32 w-[2px] overflow-hidden bg-white/10">
        <motion.div
          style={{ scaleY: reducedMotion ? 1 : scrollYProgress }}
          className="h-full w-full origin-top bg-[#10B981]"
        />
      </div>
      <span className="mt-1 origin-center rotate-90 font-mono text-[10px] tracking-[0.1em] text-[#10B981] tabular-nums">
        {formatted}%
      </span>
    </aside>
  );
}
