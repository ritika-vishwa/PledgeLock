import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../lib/theme';

const AUTH_WORKSPACE_RE = /^\/(dashboard|receipts|pledges|warehouse|audit|settings)(\/|$)/;

export function AmbientBackground() {
  const { pathname } = useLocation();
  const isAuthenticatedWorkspace = AUTH_WORKSPACE_RE.test(pathname);
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const rotateY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [8, -8]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const emblemOpacity = useTransform(
    scrollYProgress,
    [0, 0.35, 0.7, 1],
    isAuthenticatedWorkspace
      ? [0.035, 0.04, 0.04, 0.035]
      : isLight
        ? [0.1, 0.16, 0.13, 0.1]
        : [0.14, 0.24, 0.19, 0.14],
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-canvas"
    >
      <img
        src={isLight ? '/pledgelock-hero-light.webp' : '/pledgelock-hero.webp'}
        alt=""
        className={`h-full w-full object-cover transition-all duration-300 ${
          isAuthenticatedWorkspace
            ? isLight
              ? 'opacity-[0.04] mix-blend-multiply'
              : 'opacity-[0.045] mix-blend-screen'
            : isLight
              ? 'opacity-55 mix-blend-multiply'
              : 'opacity-65 mix-blend-screen'
        }`}
      />

      {/* Scroll-linked centered architectural shield & lock emblem (public/landing only) */}
      {!isAuthenticatedWorkspace && (
        <div
          className="fixed inset-0 flex items-center justify-center"
          style={{ perspective: '1000px' }}
        >
          <motion.div
            style={
              reducedMotion
                ? { opacity: isLight ? 0.12 : 0.16 }
                : {
                    rotateY,
                    rotateX,
                    scale,
                    opacity: emblemOpacity,
                    transformStyle: 'preserve-3d',
                  }
            }
            className="will-change-transform"
          >
          <svg
            viewBox="0 0 280 320"
            className="h-[340px] w-[300px] sm:h-[420px] sm:w-[360px]"
            fill="none"
          >
            {/* Outer architectural shield */}
            <path
              d="M140 16L252 62V148C252 222 204 276 140 304C76 276 28 222 28 148V62L140 16Z"
              stroke="var(--pl-accent)"
              strokeWidth="1.25"
            />
            <path
              d="M140 34L234 73V147C234 210 193 257 140 282C87 257 46 210 46 147V73L140 34Z"
              stroke="var(--pl-line-strong)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            {/* Crosshair architectural axes */}
            <line
              x1="140"
              y1="16"
              x2="140"
              y2="304"
              stroke="var(--pl-line)"
              strokeWidth="1"
            />
            <line
              x1="28"
              y1="148"
              x2="252"
              y2="148"
              stroke="var(--pl-line)"
              strokeWidth="1"
            />
            {/* Centered geometric lock core */}
            <rect
              x="104"
              y="138"
              width="72"
              height="62"
              stroke="var(--pl-accent)"
              strokeWidth="1.4"
            />
            <path
              d="M118 138V118C118 105.85 127.85 96 140 96C152.15 96 162 105.85 162 118V138"
              stroke="var(--pl-accent)"
              strokeWidth="1.4"
            />
            <circle cx="140" cy="166" r="6" stroke="var(--pl-accent)" strokeWidth="1.25" />
            <line x1="140" y1="172" x2="140" y2="184" stroke="var(--pl-accent)" strokeWidth="1.25" />
          </svg>
        </motion.div>
        </div>
      )}

      <div
        className={`absolute inset-0 ${
          isLight
            ? 'bg-gradient-to-b from-[#f8fafc]/30 via-transparent to-[#f8fafc]/50'
            : 'bg-gradient-to-b from-[#09090b]/25 via-transparent to-[#09090b]/50'
        }`}
      />
    </div>
  );
}
