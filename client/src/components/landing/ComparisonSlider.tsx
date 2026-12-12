import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { GripVertical, ShieldAlert, ShieldCheck } from 'lucide-react';

export function ComparisonSlider() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(4, Math.min(96, pct)));
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e: PointerEvent) => {
      updateFromClientX(e.clientX);
    };
    const handleUp = () => {
      setDragging(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging, updateFromClientX]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(4, p - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(96, p + 5));
    }
  };

  return (
    <section
      aria-label="Legacy Paper Silos vs PledgeLock Registry Comparison"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
            <span className="h-px w-4 bg-accent" />
            INTERACTIVE COMPARISON
          </div>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
            Paper silos.{' '}
            <span className="text-[#10B981]">Deterministic ledger.</span>
          </h2>
        </div>
        <p className="font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
          DRAG DIVIDER HANDLE LEFT / RIGHT ({Math.round(position)}%)
        </p>
      </div>

      <div
        ref={trackRef}
        onPointerDown={(e) => {
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        className="relative h-[320px] w-full cursor-ew-resize select-none overflow-hidden border border-white/10 bg-[#0B0B0D] sm:h-[290px]"
      >
        {/* Right Base Layer: PledgeLock Registry (crisp emerald state) */}
        <div className="absolute inset-0 flex flex-col justify-between bg-[#0E1311] p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 border border-[#10B981]/40 bg-[#10B981]/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" />
              PLEDGELOCK REGISTRY
            </span>
            <span className="font-mono text-[10px] tracking-[0.08em] text-[#10B981]">
              ACTIVE INDEX ENFORCED
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div className="border border-[#10B981]/25 bg-[#090D0B] p-4">
              <div className="font-mono text-[9px] text-zinc-400">ALLOCATION</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-white sm:text-sm">
                1 Active Index → 1 Verified Lender
              </div>
            </div>
            <div className="border border-[#10B981]/25 bg-[#090D0B] p-4">
              <div className="font-mono text-[9px] text-zinc-400">STATUS</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-[#10B981] sm:text-sm">
                LOCKED (E11000)
              </div>
            </div>
            <div className="border border-[#10B981]/25 bg-[#090D0B] p-4">
              <div className="font-mono text-[9px] text-zinc-400">AUDIT LAG</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-white sm:text-sm">
                &lt; 50ms
              </div>
            </div>
            <div className="border border-[#10B981]/25 bg-[#090D0B] p-4">
              <div className="font-mono text-[9px] text-zinc-400">RISK PROFILE</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-[#10B981] sm:text-sm">
                Cryptographically Blocked
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400">
            <span>SHA-256 FINGERPRINT + ED25519 SIGNATURE</span>
            <span className="text-[#10B981]">ZERO DUPLICATE LIENS</span>
          </div>
        </div>

        {/* Left Clipped Layer: Legacy Paper & Siloed Ledgers (dimmed red/amber state) */}
        <div
          className="absolute inset-0 flex flex-col justify-between bg-[#130E10] p-6 sm:p-10"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              LEGACY PAPER &amp; SILOED LEDGERS
            </span>
            <span className="font-mono text-[10px] tracking-[0.08em] text-amber-400/90">
              UNVERIFIED RECONCILIATION
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div className="border border-rose-500/20 bg-[#0D090A] p-4">
              <div className="font-mono text-[9px] text-zinc-500">ALLOCATION</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-zinc-200 sm:text-sm">
                3 Banks → 1 Warehouse Receipt
              </div>
            </div>
            <div className="border border-amber-500/25 bg-[#0D090A] p-4">
              <div className="font-mono text-[9px] text-zinc-500">STATUS</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-amber-400 sm:text-sm">
                UNKNOWN
              </div>
            </div>
            <div className="border border-rose-500/20 bg-[#0D090A] p-4">
              <div className="font-mono text-[9px] text-zinc-500">AUDIT LAG</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-zinc-200 sm:text-sm">
                14–30 Days
              </div>
            </div>
            <div className="border border-rose-500/30 bg-[#0D090A] p-4">
              <div className="font-mono text-[9px] text-zinc-500">RISK PROFILE</div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-rose-400 sm:text-sm">
                Silent Double-Pledge
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
            <span>DISCONNECTED BANK SPREADSHEETS</span>
            <span className="text-rose-400">DISCOVERED ONLY AT DEFAULT</span>
          </div>
        </div>

        {/* Vertical Emerald Drag Divider & Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-20 w-[2px] -translate-x-1/2 bg-[#10B981]"
          style={{ left: `${position}%` }}
        >
          <button
            type="button"
            role="slider"
            aria-label="Compare legacy ledgers and PledgeLock registry"
            aria-valuemin={4}
            aria-valuemax={96}
            aria-valuenow={Math.round(position)}
            onKeyDown={handleKeyDown}
            className="pointer-events-auto absolute top-1/2 left-1/2 flex h-10 w-8 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center border border-[#10B981] bg-[#0B0B0D] text-[#10B981] shadow-lg focus:outline-none focus:ring-2 focus:ring-[#10B981]"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
