import { useState } from "react";
import { Menu, X } from "lucide-react";

interface NavbarProps {
  onLaunchRegistry: () => void;
}

const NAV_LINKS = [
  { label: "Overview", href: "#overview" },
  { label: "Demo", href: "#demo" },
  { label: "Workflow", href: "#workflow" },
  { label: "Architecture", href: "#architecture" },
  { label: "Safeguards", href: "#safeguards" },
] as const;

export function Navbar({ onLaunchRegistry }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0B0B0D]/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        {/* Brand mark */}
        <a
          href="#overview"
          className="flex items-center gap-3 group focus:outline-none"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="shrink-0"
            aria-hidden="true"
          >
            <polygon
              points="12,2 21,7 21,17 12,22 3,17 3,7"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <rect x="9.5" y="9.5" width="5" height="5" fill="#E11D48" />
          </svg>
          <span className="font-sans font-bold tracking-tight text-sm text-white">
            PLEDGELOCK
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400 border border-white/10 px-1.5 py-0.5 bg-[#111114]">
            v1.0
          </span>
        </a>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLaunchRegistry}
            className="bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-medium px-4 py-2 rounded-sm transition-colors whitespace-nowrap"
          >
            Launch Registry
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="md:hidden p-2 border border-white/10 text-zinc-400 hover:text-white hover:border-white/25 transition-colors"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-white/10 bg-[#0B0B0D]/95 px-6 py-4 flex flex-col gap-3"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="text-sm text-zinc-400 hover:text-white py-1 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
