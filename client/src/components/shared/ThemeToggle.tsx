import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../lib/theme';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex h-[34px] items-center gap-1.5 border border-line bg-panel px-2.5 font-mono text-[10px] font-semibold text-dim transition-colors hover:border-line-strong hover:text-ink cursor-pointer"
    >
      {isDark ? <Sun className="h-3.5 w-3.5 text-accent" /> : <Moon className="h-3.5 w-3.5 text-accent" />}
      <span className="hidden sm:inline">{isDark ? 'LIGHT' : 'DARK'}</span>
    </button>
  );
}
