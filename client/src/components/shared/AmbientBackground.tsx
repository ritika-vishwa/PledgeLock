import { useTheme } from '../../lib/theme';

export function AmbientBackground() {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-canvas"
    >
      <img
        src="/pledgelock-hero.webp"
        alt=""
        className={`h-full w-full object-cover transition-all duration-300 ${
          isLight
            ? 'opacity-45 invert hue-rotate-180 mix-blend-multiply'
            : 'opacity-65 mix-blend-screen'
        }`}
      />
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
