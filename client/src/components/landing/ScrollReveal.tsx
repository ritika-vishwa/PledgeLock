import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

export const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ScrollReveal({
  children,
  delay = 0,
  y = 44,
  x = 0,
  direction,
  duration = 0.72,
  scale = 0.96,
  blur = true,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  x?: number;
  direction?: 'up' | 'left' | 'right';
  duration?: number;
  scale?: number;
  blur?: boolean;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  const initialX =
    direction === 'left' ? -44 : direction === 'right' ? 44 : x;
  const initialY = direction === 'left' || direction === 'right' ? 16 : y;

  return (
    <motion.div
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: initialY,
              x: initialX,
              scale,
              ...(blur ? { filter: 'blur(5px)' } : {}),
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
        x: 0,
        scale: 1,
        ...(blur ? { filter: 'blur(0px)' } : {}),
      }}
      viewport={{ once: true, amount: 0.15, margin: '0px 0px -80px 0px' }}
      transition={{ duration, delay, ease: ARCH_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Continuous scroll-driven depth wrapper: scales and lifts showcase blocks
 * smoothly as they travel from the bottom edge into the reading zone.
 */
export function ScrollScaleFrame({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [0.35, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [48, 0]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ scale, opacity, y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
