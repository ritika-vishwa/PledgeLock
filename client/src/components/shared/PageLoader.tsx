import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../lib/theme';
import { BrandLogo } from './BrandLogo';

export function PageLoader({ forceShow = false }: { forceShow?: boolean }) {
  const location = useLocation();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [routeLoading, setRouteLoading] = useState(true);

  useEffect(() => {
    setRouteLoading(true);
    const timer = window.setTimeout(() => setRouteLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  if (!routeLoading && !forceShow) return null;

  return (
    <div
      role="region"
      aria-label="Workspace loading"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-canvas/90 backdrop-blur-md transition-opacity"
    >
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading PledgeLock workspace"
        className="relative w-[min(440px,calc(100%-32px))] border border-line-strong bg-surface p-6 shadow-2xl"
      >
        <div className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t border-l border-accent" />
        <div className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r border-b border-accent" />

        <div className="mb-4 flex items-center justify-between">
          <BrandLogo />
          <span className="font-mono text-[9px] font-semibold tracking-[0.08em] text-accent">
            ● LOADING MODULE
          </span>
        </div>

        <div
          className={`relative aspect-video w-full overflow-hidden border border-line ${
            isLight ? 'bg-panel' : 'bg-[#09090b]'
          }`}
        >
          <img
            src={isLight ? '/pledgelock-hero-light.webp' : '/pledgelock-hero.webp'}
            alt="PledgeLock loading animation"
            className={`h-full w-full object-cover ${isLight ? 'mix-blend-multiply' : ''}`}
          />
        </div>

        <div className="mt-4 flex items-center justify-between font-mono text-[9px] tracking-[0.08em] text-subtle">
          <span>SHA-256 + MONGODB INDEX VERIFIED</span>
          <span className="text-accent">SYNCING…</span>
        </div>
      </div>
    </div>
  );
}
