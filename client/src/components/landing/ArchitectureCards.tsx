import { useState, type MouseEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Blocks, Fingerprint, GitCommitHorizontal } from 'lucide-react';
import { useTheme } from '../../lib/theme';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface DiagramPalette {
  nodeFill: string;
  fg: string;
  muted: string;
  emerald: string;
  red: string;
  pulseDot: string;
}

interface ArchitectureCardSpec {
  num: string;
  title: string;
  desc: string;
  foot: string;
  icon: typeof Blocks;
  renderSvg: (reducedMotion: boolean | null, palette: DiagramPalette) => ReactNode;
}

const CAPABILITY_COLUMNS: readonly ArchitectureCardSpec[] = [
  {
    num: '01 / PARTIAL UNIQUE INDEX',
    title: 'MongoDB E11000 Interlock',
    desc: 'A partial unique index on active and in-flight pledges guarantees at the MongoDB storage engine level that a receipt can hold only one encumbrance.',
    foot: 'ONE RECEIPT. ONE LIEN.',
    icon: Blocks,
    renderSvg: (reducedMotion, p) => (
      <svg viewBox="0 0 260 80" className="h-20 w-full" fill="none" aria-hidden="true">
        {/* Top line passing cleanly through lock gate in emerald */}
        <line x1="14" y1="24" x2="246" y2="24" stroke={p.emerald} strokeWidth="1.25" />
        <circle cx="24" cy="24" r="3" fill={p.emerald} />
        <circle cx="238" cy="24" r="3" fill={p.emerald} />
        {!reducedMotion && (
          <circle r="2.5" cy="24" fill={p.pulseDot}>
            <animate attributeName="cx" values="24;238" dur="2.2s" repeatCount="indefinite" />
          </circle>
        )}

        {/* Bottom competing line blocked dashed red at gate */}
        <line
          x1="14"
          y1="56"
          x2="112"
          y2="56"
          stroke={p.red}
          strokeDasharray="4 3"
          strokeWidth="1.25"
        />
        <line x1="154" y1="56" x2="246" y2="56" stroke={p.muted} strokeDasharray="3 4" strokeWidth="1" />
        <path d="M106 49L118 63M118 49L106 63" stroke={p.red} strokeWidth="1.5" />

        {/* Central Lock Gate */}
        <rect x="116" y="12" width="32" height="56" fill={p.nodeFill} stroke={p.fg} strokeOpacity="0.45" strokeWidth="1" />
        <rect x="124" y="34" width="16" height="14" stroke={p.emerald} strokeWidth="1.2" />
        <path d="M128 34V29C128 26.8 129.8 25 132 25C134.2 25 136 26.8 136 29V34" stroke={p.fg} strokeWidth="1.1" />
      </svg>
    ),
  },
  {
    num: '02 / SHA-256 FINGERPRINTING',
    title: 'Canonical Receipt Digest',
    desc: 'Deterministic SHA-256 hashing and ed25519 verification catch any post-issuance field tampering with 409 RECEIPT_HASH_MISMATCH.',
    foot: 'VERIFY AT ISSUANCE & PLEDGE',
    icon: Fingerprint,
    renderSvg: (reducedMotion, p) => (
      <svg viewBox="0 0 260 80" className="h-20 w-full" fill="none" aria-hidden="true">
        {/* Document block */}
        <rect x="16" y="14" width="54" height="52" fill={p.nodeFill} stroke={p.muted} strokeWidth="1" />
        <line x1="25" y1="28" x2="60" y2="28" stroke={p.fg} strokeWidth="1" />
        <line x1="25" y1="39" x2="54" y2="39" stroke={p.fg} strokeWidth="1" />
        <line x1="25" y1="50" x2="48" y2="50" stroke={p.emerald} strokeWidth="1.2" />

        {/* Hash pipeline */}
        <line x1="70" y1="40" x2="112" y2="40" stroke={p.muted} strokeDasharray="3 3" strokeWidth="1" />
        <polygon points="112,26 142,40 112,54" fill={p.nodeFill} stroke={p.fg} strokeWidth="1" />
        <line x1="142" y1="40" x2="174" y2="40" stroke={p.emerald} strokeWidth="1.2" />

        {/* Pulsing emerald digest bar */}
        <rect x="174" y="22" width="70" height="36" fill={p.nodeFill} stroke={p.emerald} strokeWidth="1.2" />
        <rect x="184" y="36" width="50" height="8" fill={p.emerald} fillOpacity={reducedMotion ? '0.65' : '0.45'}>
          {!reducedMotion && (
            <animate attributeName="fillOpacity" values="0.25;0.9;0.25" dur="1.8s" repeatCount="indefinite" />
          )}
        </rect>
      </svg>
    ),
  },
  {
    num: '03 / CUSTODY CHAIN',
    title: 'Hash-Linked Audit Trail',
    desc: 'Every mint, custody confirmation, 4-eyes approval, blocked double-pledge, and release links prevHash → hash for offline CLI auditing.',
    foot: 'VERIFY FULL CHAIN',
    icon: GitCommitHorizontal,
    renderSvg: (reducedMotion, p) => (
      <svg viewBox="0 0 260 80" className="h-20 w-full" fill="none" aria-hidden="true">
        {/* Connecting axis */}
        <line x1="48" y1="40" x2="212" y2="40" stroke={p.muted} strokeWidth="1.2" />

        {/* Animated emerald pulse traveling along connecting lines */}
        {!reducedMotion && (
          <circle r="3" cy="40" fill={p.emerald}>
            <animate attributeName="cx" values="48;212" dur="2.4s" repeatCount="indefinite" />
          </circle>
        )}

        {/* 3 Linked Chain Blocks */}
        <rect x="20" y="22" width="44" height="36" fill={p.nodeFill} stroke={p.fg} strokeWidth="1" />
        <line x1="28" y1="40" x2="56" y2="40" stroke={p.muted} strokeWidth="1" />

        <rect x="108" y="22" width="44" height="36" fill={p.nodeFill} stroke={p.emerald} strokeWidth="1.25" />
        <circle cx="130" cy="40" r="4" fill={p.emerald} />

        <rect x="196" y="22" width="44" height="36" fill={p.nodeFill} stroke={p.fg} strokeWidth="1" />
        <line x1="204" y1="40" x2="232" y2="40" stroke={p.emerald} strokeWidth="1.2" />
      </svg>
    ),
  },
];

function SpotlightArchitectureCard({
  col,
  index,
}: {
  col: ArchitectureCardSpec;
  index: number;
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const palette: DiagramPalette = isLight
    ? {
        nodeFill: '#FFFFFF',
        fg: '#0F172A',
        muted: '#94A3B8',
        emerald: '#047857',
        red: '#DC2626',
        pulseDot: '#047857',
      }
    : {
        nodeFill: '#0B0B0D',
        fg: '#FFFFFF',
        muted: '#52525B',
        emerald: '#10B981',
        red: '#EF4444',
        pulseDot: '#FFFFFF',
      };
  const reducedMotion = useReducedMotion();
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const Icon = col.icon;

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 42, scale: 0.96, filter: 'blur(4px)' }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.18, margin: '0px 0px -70px 0px' }}
      transition={{ duration: 0.68, delay: index * 0.12, ease: ARCH_EASE }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCursor(null)}
      className={`group relative overflow-hidden p-6 transition-colors ${
        index < 2 ? 'border-b border-line md:border-r md:border-b-0' : ''
      }`}
    >
      {/* Cursor-tracking emerald surface spotlight sheen */}
      {cursor && !reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(300px circle at ${cursor.x}px ${cursor.y}px, rgba(16, 185, 129, 0.12), transparent 72%)`,
          }}
        />
      )}

      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <span className="flex h-10 w-10 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
            <Icon className="h-5 w-5" />
          </span>
          <span className="font-mono text-[9px] tracking-[0.07em] text-subtle">
            {col.num}
          </span>
        </div>

        {/* Compact h-20 minimalist SVG micro-diagram (adapts to light/dark theme) */}
        <div className="mt-5 border border-line bg-code px-2 py-1">
          {col.renderSvg(reducedMotion, palette)}
        </div>

        <h3 className="mt-5 text-base font-semibold tracking-tight text-ink">
          {col.title}
        </h3>
        <p className="mt-2.5 min-h-[60px] text-xs leading-[1.65] text-dim">
          {col.desc}
        </p>
        <div className="mt-6 flex items-center justify-between border-t border-line pt-4 font-mono text-[9px] tracking-[0.07em] text-dim">
          <span>{col.foot}</span>
          <ArrowUpRight className="h-4 w-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </motion.article>
  );
}

export function ArchitectureCardsGrid() {
  return (
    <div className="grid grid-cols-1 border border-line bg-surface md:grid-cols-3">
      {CAPABILITY_COLUMNS.map((col, idx) => (
        <SpotlightArchitectureCard key={col.num} col={col} index={idx} />
      ))}
    </div>
  );
}
