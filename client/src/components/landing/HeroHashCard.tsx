import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Fingerprint, ShieldAlert, ShieldCheck } from 'lucide-react';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SCRAMBLE_HEX = '0123456789abcdef';
const SCRAMBLE_NUMS = '0123456789';

async function sha256HexClient(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function scrambleString(target: string, charset: string, progress: number): string {
  const lockedCount = Math.floor(target.length * progress);
  return target
    .split('')
    .map((ch, idx) => {
      if (idx < lockedCount || ch === ' ') return ch;
      return charset[(idx * 7 + Math.floor(progress * 31)) % charset.length];
    })
    .join('');
}

export function HeroHashCard() {
  const reducedMotion = useReducedMotion();
  const [tamperedPreview, setTamperedPreview] = useState(false);
  const [borderFlash, setBorderFlash] = useState(false);
  const [genesisHash, setGenesisHash] = useState('');
  const [liveHash, setLiveHash] = useState('');
  const [displayQty, setDisplayQty] = useState('500 MT');
  const [displayLiveHash, setDisplayLiveHash] = useState('');
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const baseStr = 'WR-1042|WH-KNL-04|Basmati Rice|500';
    const liveStr = tamperedPreview ? 'WR-1042|WH-KNL-04|Basmati Rice|550' : baseStr;

    Promise.all([sha256HexClient(baseStr), sha256HexClient(liveStr)]).then(([g, l]) => {
      if (!active) return;
      setGenesisHash(g);
      setLiveHash(l);
      if (reducedMotion) {
        setDisplayQty(tamperedPreview ? '550 MT' : '500 MT');
        setDisplayLiveHash(l);
      }
    });

    return () => {
      active = false;
    };
  }, [tamperedPreview, reducedMotion]);

  // Brief monospace character-scramble effect when toggling tamper simulation
  useEffect(() => {
    if (!liveHash || reducedMotion) return;

    const targetQty = tamperedPreview ? '550 MT' : '500 MT';
    const start = performance.now();
    const duration = 280;
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      if (progress >= 1) {
        setDisplayQty(targetQty);
        setDisplayLiveHash(liveHash);
        return;
      }
      const scrambledDigits = scrambleString(tamperedPreview ? '550' : '500', SCRAMBLE_NUMS, progress);
      setDisplayQty(`${scrambledDigits} MT`);
      setDisplayLiveHash(scrambleString(liveHash, SCRAMBLE_HEX, progress));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [liveHash, tamperedPreview, reducedMotion]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const handleToggleTamper = () => {
    const next = !tamperedPreview;
    setTamperedPreview(next);

    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }

    if (next) {
      setBorderFlash(true);
      flashTimerRef.current = window.setTimeout(() => setBorderFlash(false), 400);
    } else {
      setBorderFlash(false);
    }
  };

  const mismatch = Boolean(genesisHash && liveHash && genesisHash !== liveHash);
  const shownLive = displayLiveHash || liveHash;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.14, ease: ARCH_EASE }}
      className={`relative border bg-surface shadow-xl transition-colors duration-300 ${
        borderFlash
          ? 'border-[#EF4444]'
          : mismatch
            ? 'border-[#EF4444]/50'
            : 'border-line-strong'
      }`}
    >
      <div
        className={`pointer-events-none absolute -top-px -left-px h-3 w-3 border-t border-l transition-colors ${
          mismatch ? 'border-[#EF4444]' : 'border-accent'
        }`}
      />
      <div
        className={`pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r border-b transition-colors ${
          mismatch ? 'border-[#EF4444]' : 'border-accent'
        }`}
      />

      {/* Top Bar */}
      <div className="flex h-10 items-center justify-between border-b border-line px-4 font-mono text-[9px] tracking-[0.07em]">
        <span className="text-ink">
          <span
            className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full transition-colors ${
              mismatch ? 'animate-pulse bg-[#EF4444]' : 'bg-accent'
            }`}
          />
          LIVE HASH-DIFF PREVIEW
        </span>
        <button
          type="button"
          onClick={handleToggleTamper}
          className={`border px-2.5 py-1 font-mono text-[8px] font-semibold tracking-[0.06em] transition-colors ${
            mismatch
              ? 'border-[#EF4444]/60 bg-[#EF4444]/10 text-[#EF4444] hover:bg-[#EF4444]/20'
              : 'border-line-strong bg-panel text-ink hover:border-accent hover:text-accent'
          }`}
        >
          {tamperedPreview ? 'RESTORE 500 MT' : 'SIMULATE TAMPER'}
        </button>
      </div>

      <div className="p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <span className="font-mono text-[9px] tracking-[0.1em] text-subtle">
              RECEIPT FINGERPRINT
            </span>
            <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">
              Integrity at a glance.
            </h2>
          </div>
          <div
            className={`flex h-11 w-11 items-center justify-center border transition-colors duration-250 ${
              mismatch
                ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]'
                : 'border-accent/25 bg-accent/[0.08] text-accent'
            }`}
          >
            <Fingerprint className="h-6 w-6" />
          </div>
        </div>

        {/* Receipt Specimen */}
        <div className="border border-line bg-panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] text-subtle">
            <span>e-NWR RECEIPT · WH-KNL-04</span>
            {mismatch ? (
              <span className="inline-flex items-center gap-1.5 border border-[#EF4444]/50 bg-[#EF4444]/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-[#EF4444]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#EF4444]" />
                TAMPER DETECTED — 409 MISMATCH
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                ACTIVE
              </span>
            )}
          </div>

          <div className="mt-3 mb-4 flex items-center justify-between font-mono text-base font-semibold text-ink">
            <span>WR-1042</span>
            <span className="text-xs text-subtle">↗</span>
          </div>

          <div className="flex gap-14 font-mono text-[9px] text-subtle">
            <div>
              <div>COMMODITY</div>
              <div className="mt-1 font-sans text-xs font-semibold text-ink">
                Basmati Rice
              </div>
            </div>
            <div>
              <div>QUANTITY</div>
              <div
                className={`mt-1 font-mono text-xs font-semibold transition-colors ${
                  mismatch ? 'text-[#EF4444]' : 'text-ink'
                }`}
              >
                {displayQty}
              </div>
            </div>
          </div>
        </div>

        {/* Issuance vs Live SHA-256 Hash */}
        <div className="space-y-2 py-4 font-mono text-[10px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[9px] text-subtle">ISSUANCE HASH</span>
            <code className="text-ink">
              {genesisHash ? `${genesisHash.slice(0, 14)}...${genesisHash.slice(-6)}` : '…'}
            </code>
            <Check className="h-3.5 w-3.5 text-accent" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[9px] text-subtle">LIVE HASH</span>
            <code className={mismatch ? 'text-[#EF4444]' : 'text-ink'}>
              {shownLive ? `${shownLive.slice(0, 14)}...${shownLive.slice(-6)}` : '…'}
            </code>
            {mismatch ? (
              <ShieldAlert className="h-3.5 w-3.5 text-[#EF4444]" />
            ) : (
              <Check className="h-3.5 w-3.5 text-accent" />
            )}
          </div>
        </div>

        {/* Enforcement Result Banner */}
        <div
          className={`flex items-center justify-between border px-3.5 py-3 font-mono text-[9px] font-semibold transition-colors duration-250 ${
            mismatch
              ? 'border-[#EF4444]/40 bg-[#EF4444]/[0.10] text-[#EF4444]'
              : 'border-accent/25 bg-accent/[0.08] text-accent'
          }`}
        >
          <span className="flex items-center gap-2">
            {mismatch ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {mismatch ? 'RECEIPT_HASH_MISMATCH' : 'DOUBLE_PLEDGE_DETECTED GUARDED'}
          </span>
          <span className="flex items-center gap-1">
            {mismatch ? 'PLEDGE BLOCKED' : 'E11000 ACTIVE'} <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </div>

      <div className="flex h-8 items-center justify-between border-t border-line px-4 font-mono text-[8px] text-subtle">
        <span>● WEB CRYPTO API / NODE CRYPTO PARITY</span>
        <span>SHA-256 + ed25519</span>
      </div>
    </motion.div>
  );
}
