import { cn } from '../../lib/design';
import { useTheme } from '../../lib/theme';

export function BrandLogo({
  className,
  showSub = false,
}: {
  className?: string;
  showSub?: boolean;
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap', className)}>
      <span
        className={cn(
          'flex h-8 w-8 items-center justify-center border border-accent/35',
          isLight ? 'bg-white' : 'bg-[#09090b]',
        )}
      >
        <img
          src={isLight ? '/pledgelock-logo-light.jpg' : '/pledgelock-logo.jpg'}
          alt="PledgeLock emblem"
          className={cn(
            'h-6 w-6 object-contain',
            isLight ? 'mix-blend-multiply' : 'mix-blend-screen',
          )}
        />
      </span>
      <span className="text-[15px] font-extrabold tracking-[0.04em] text-ink">
        PLEDGE<span className="font-normal text-dim">LOCK</span>
      </span>
      {showSub && (
        <>
          <span className="hidden h-6 w-px bg-line sm:inline-block" />
          <span className="hidden font-mono text-[8px] leading-[1.4] tracking-[0.09em] text-subtle sm:inline-block">
            INSTITUTIONAL
            <br />
            CONSOLE
          </span>
        </>
      )}
    </span>
  );
}
