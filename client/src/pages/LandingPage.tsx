import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Check,
  Database,
  FileKey2,
  Fingerprint,
  GitCommitHorizontal,
  LockKeyhole,
  PackageCheck,
  Play,
  ShieldAlert,
  ShieldCheck,
  ShieldEllipsis,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { BrandLogo } from '../components/shared/BrandLogo';
import { CodeBlock } from '../components/shared/CodeBlock';
import { StatusChip } from '../components/shared/StatusChip';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { Button } from '../components/ui/button';
import { roleHomePath, useAuth } from '../lib/auth';

const UNIQUE_INDEX_CODE = `pledgeSchema.index(
  { receiptFingerprint: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["requested", "custody_confirmed", "verified", "active"] },
    },
  }
);`;

async function sha256HexClient(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export default function LandingPage() {
  const { user } = useAuth();
  const [tamperedPreview, setTamperedPreview] = useState(false);
  const [genesisHash, setGenesisHash] = useState('');
  const [liveHash, setLiveHash] = useState('');

  useEffect(() => {
    let active = true;
    const baseStr = 'WR-1042|WH-KNL-04|Basmati Rice|500';
    const liveStr = tamperedPreview
      ? 'WR-1042|WH-KNL-04|Basmati Rice|800'
      : baseStr;

    Promise.all([sha256HexClient(baseStr), sha256HexClient(liveStr)]).then(([g, l]) => {
      if (active) {
        setGenesisHash(g);
        setLiveHash(l);
      }
    });

    return () => {
      active = false;
    };
  }, [tamperedPreview]);

  const mismatch = Boolean(genesisHash && liveHash && genesisHash !== liveHash);
  const demoTarget = user ? roleHomePath(user.role) : '/login';

  return (
    <div className="relative z-10 flex min-h-screen flex-col text-ink">
      {/* Row 1: Institutional Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-4 px-5 lg:px-8">
          <div className="flex items-center gap-7">
            <Link to="/" aria-label="PledgeLock home">
              <BrandLogo showSub />
            </Link>

            <div className="hidden items-center gap-4 font-mono text-[9px] tracking-[0.07em] text-subtle xl:flex">
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                SHA-256 LOCKED
              </span>
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                PARTIAL UNIQUE INDEX
              </span>
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                ZERO DOUBLE-PLEDGE
              </span>
              <span className="flex items-center gap-1.5">
                <i className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                AUDIT READY
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            <nav className="hidden items-center gap-6 text-xs font-semibold text-dim md:flex">
              <a href="#walkthrough" className="hover:text-ink">
                Product
              </a>
              <Link to="/verify" className="hover:text-ink">
                Verify
              </Link>
              <Link to="/docs" className="hover:text-ink">
                API Docs
              </Link>
            </nav>
            <ThemeToggle />
            <Link to={demoTarget}>
              <Button size="sm">
                Open Live Demo <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Row 2: Sub-Nav Strip */}
      <div className="border-b border-line bg-subnav/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[51px] w-[min(1380px,calc(100%-40px))] items-center justify-between lg:w-[min(1380px,calc(100%-96px))]">
          <nav className="flex h-full items-stretch gap-7 overflow-x-auto">
            <Link
              to="/"
              className="flex items-center gap-2 border-b border-accent text-xs font-semibold whitespace-nowrap text-ink"
            >
              <span className="font-mono text-[9px] text-accent">01</span>
              Overview
            </Link>
            <Link
              to="/verify"
              className="flex items-center gap-2 border-b border-transparent text-xs font-semibold whitespace-nowrap text-dim hover:text-ink"
            >
              <span className="font-mono text-[9px] text-subtle">02</span>
              Public Verify
            </Link>
            <Link
              to="/docs"
              className="flex items-center gap-2 border-b border-transparent text-xs font-semibold whitespace-nowrap text-dim hover:text-ink"
            >
              <span className="font-mono text-[9px] text-subtle">03</span>
              API Docs
            </Link>
            <Link
              to={demoTarget}
              className="flex items-center gap-2 border-b border-transparent text-xs font-semibold whitespace-nowrap text-dim hover:text-ink"
            >
              <span className="font-mono text-[9px] text-subtle">04</span>
              Console Login
            </Link>
          </nav>

          <div className="hidden items-center gap-2 font-mono text-[9px] tracking-[0.07em] text-accent sm:flex">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
            MONGODB INDEX ENFORCED
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(var(--pl-line) 1px, transparent 1px), linear-gradient(90deg, var(--pl-line) 1px, transparent 1px)',
            backgroundSize: '54px 54px',
            maskImage: 'linear-gradient(to right, transparent, black 60%, transparent)',
          }}
        />

        <div className="relative mx-auto grid min-h-[540px] w-[min(1380px,calc(100%-40px))] grid-cols-1 items-center gap-12 pt-14 pb-20 lg:w-[min(1380px,calc(100%-96px))] lg:grid-cols-[1fr_560px] lg:gap-14">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              THE COLLATERAL INTEGRITY LAYER
              <span className="h-3 w-px bg-line-strong" />
              MONGODB + ed25519
            </div>

            <h1 className="mt-6 text-[44px] leading-[1.06] font-semibold tracking-[-0.055em] text-ink sm:text-[64px]">
              Collateral moves fast.
              <br />
              <span className="text-dim">Fraud shouldn&apos;t.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-[1.7] text-dim">
              The second pledge cannot commit. PledgeLock is a warehouse-receipt collateral
              registry enforced by a MongoDB partial unique index and canonical SHA-256
              fingerprinting—not paperwork.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={demoTarget}>
                <Button size="lg">
                  Open live demo <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/docs">
                <Button variant="secondary" size="lg">
                  Read the spec <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-2 font-mono text-[9px] tracking-[0.07em] text-subtle">
              <ShieldCheck className="h-4 w-4 text-accent" />
              <span>ONE RECEIPT. ONE ACTIVE LIEN. HASH-LINKED CUSTODY CHAIN INCLUDED.</span>
            </div>

            <div className="mt-8 hidden items-center gap-3.5 font-mono text-[9px] text-accent lg:flex">
              [ 01 — 04 ] <span className="text-subtle">SCROLL TO EXPLORE</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Right Live Verification & Double-Pledge Card */}
          <div className="relative border border-line-strong bg-surface shadow-xl">
            <div className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t border-l border-accent" />
            <div className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r border-b border-accent" />

            <div className="flex h-10 items-center justify-between border-b border-line px-4 font-mono text-[9px] tracking-[0.07em]">
              <span className="text-ink">
                <span
                  className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                    mismatch ? 'bg-[#f43f5e]' : 'bg-accent'
                  }`}
                />
                LIVE HASH-DIFF PREVIEW
              </span>
              <button
                type="button"
                onClick={() => setTamperedPreview((v) => !v)}
                className="border border-line-strong bg-panel px-2 py-1 font-mono text-[8px] text-ink hover:border-accent"
              >
                {tamperedPreview ? 'RESTORE 500 MT' : 'TEST +300 MT TAMPER'}
              </button>
            </div>

            <div className="p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <span className="font-mono text-[9px] tracking-[0.1em] text-subtle">
                    RECEIPT FINGERPRINT
                  </span>
                  <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-ink">
                    Integrity at a glance.
                  </h3>
                </div>
                <div className="flex h-11 w-11 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                  <Fingerprint className="h-6 w-6" />
                </div>
              </div>

              <div className="border border-line bg-panel p-4">
                <div className="flex items-center justify-between font-mono text-[9px] text-subtle">
                  <span>e-NWR RECEIPT · WH-KNL-04</span>
                  <StatusChip status={mismatch ? 'TAMPERED' : 'active'} />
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
                      className={`mt-1 font-sans text-xs font-semibold ${
                        mismatch ? 'text-[#f43f5e]' : 'text-ink'
                      }`}
                    >
                      {tamperedPreview ? '800 MT' : '500 MT'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 py-4 font-mono text-[10px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[9px] text-subtle">GENESIS HASH</span>
                  <code className="text-ink">
                    {genesisHash ? `${genesisHash.slice(0, 14)}...${genesisHash.slice(-6)}` : '…'}
                  </code>
                  <Check className="h-3.5 w-3.5 text-accent" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[9px] text-subtle">LIVE HASH</span>
                  <code className={mismatch ? 'text-[#f43f5e]' : 'text-ink'}>
                    {liveHash ? `${liveHash.slice(0, 14)}...${liveHash.slice(-6)}` : '…'}
                  </code>
                  {mismatch ? (
                    <ShieldAlert className="h-3.5 w-3.5 text-[#f43f5e]" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-accent" />
                  )}
                </div>
              </div>

              <div
                className={`flex items-center justify-between border px-3.5 py-3 font-mono text-[9px] font-semibold ${
                  mismatch
                    ? 'border-[#f43f5e]/30 bg-[#f43f5e]/[0.08] text-[#e11d48] dark:text-[#f43f5e]'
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
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-y border-line bg-surface/95">
        <div className="mx-auto grid w-[min(1380px,calc(100%-40px))] grid-cols-1 divide-y divide-line lg:w-[min(1380px,calc(100%-96px))] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="py-7 sm:pr-8">
            <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
              ₹5,600 cr
            </div>
            <div className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
              NSEL 2013 warehouse receipt collapse
            </div>
          </div>
          <div className="py-7 sm:px-8">
            <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
              $4B
            </div>
            <div className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
              Qingdao 2014 duplicate pledge scandal
            </div>
          </div>
          <div className="py-7 sm:pl-8">
            <div className="font-mono text-3xl font-semibold text-accent tabular-nums">
              13 years
            </div>
            <div className="mt-1.5 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
              Without an engine-level fix until PledgeLock
            </div>
          </div>
        </div>
      </section>

      {/* Web Preview Container (Dedicated Demo Video Stage) */}
      <section
        id="walkthrough"
        className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
      >
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              INTERACTIVE PRODUCT PREVIEW
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Watch the registry in motion<span className="text-accent">.</span>
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-dim">
            End-to-end Maker → Warehouse → 4-Eyes Checker workflow with cryptographic Proof Pack
            verification.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* 16:9 Demo Video Preview Container */}
          <div className="relative border border-line-strong bg-surface lg:col-span-7">
            <div className="pointer-events-none absolute -top-px -left-px h-3 w-3 border-t border-l border-accent" />
            <div className="pointer-events-none absolute -right-px -bottom-px h-3 w-3 border-r border-b border-accent" />

            <div className="flex h-10 items-center justify-between border-b border-line px-4 font-mono text-[9px] text-subtle">
              <span className="text-ink">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                WEB PREVIEW · DEMO VIDEO STAGE (16:9)
              </span>
              <span className="font-mono text-[9px] text-accent">READY FOR VIDEO</span>
            </div>

            <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden bg-code p-6 text-center">
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(var(--pl-line) 1px, transparent 1px), linear-gradient(90deg, var(--pl-line) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
              <div className="relative z-10 flex flex-col items-center">
                <div className="flex h-14 w-14 items-center justify-center border border-accent/40 bg-accent/10 text-accent">
                  <Play className="h-6 w-6 translate-x-0.5" />
                </div>
                <div className="mt-4 font-mono text-[10px] tracking-[0.1em] text-accent uppercase">
                  DEMO VIDEO CONTAINER
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-ink">
                  Product Walkthrough Recording Slot
                </h3>
                <p className="mt-1 max-w-sm text-xs text-dim">
                  Drop your screen-recorded demo <code className="font-mono text-ink">&lt;video&gt;</code> here, or launch the live interactive console right now.
                </p>
                <div className="mt-5">
                  <Link to={demoTarget}>
                    <Button size="sm">
                      Launch Interactive Demo <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Step Workflow Panel */}
          <div className="grid grid-cols-1 divide-y divide-line border border-line bg-surface lg:col-span-5">
            {[
              {
                num: '01 / ISSUE',
                title: 'Warehouse mints canonical e-NWR',
                desc: 'Canonical SHA-256 fingerprint computed over sorted receipt fields.',
                icon: Database,
              },
              {
                num: '02 / SIGN',
                title: 'ed25519 custodial signature',
                desc: 'Signed with the warehouse private key for zero-trust verification.',
                icon: FileKey2,
              },
              {
                num: '03 / INTERLOCK',
                title: 'MongoDB partial unique index',
                desc: 'Blocks any second lender across requested, custody, verified, and active.',
                icon: LockKeyhole,
              },
              {
                num: '04 / PROVE',
                title: 'Offline Proof Pack export',
                desc: 'Download JSON bundle and verify via node verify-proofpack.js.',
                icon: PackageCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="flex items-start gap-4 p-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-mono text-[9px] tracking-[0.08em] text-subtle">
                      {item.num}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-ink">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-dim">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust Band */}
      <section className="border-y border-line bg-surface/95">
        <div className="mx-auto flex min-h-[82px] w-[min(1380px,calc(100%-40px))] flex-wrap items-center justify-between gap-5 py-5 lg:w-[min(1380px,calc(100%-96px))]">
          <span className="max-w-[165px] font-mono text-[9px] leading-[1.7] text-subtle">
            ENFORCED BY CODE, <strong className="block text-ink">NOT PAPERWORK</strong>
          </span>
          <span className="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <FileKey2 className="h-4 w-4 text-accent" /> ed25519-signed receipts
          </span>
          <span className="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <GitCommitHorizontal className="h-4 w-4 text-accent" /> SHA-256 chain
          </span>
          <span className="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <WifiOff className="h-4 w-4 text-accent" /> Offline-capable
          </span>
          <span className="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <PackageCheck className="h-4 w-4 text-accent" /> Proof Pack export
          </span>
          <span className="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <ShieldCheck className="h-4 w-4 text-accent" /> Zero external dependencies
          </span>
        </div>
      </section>

      {/* 3-Column Capabilities Grid + Mechanism */}
      <section className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]">
        <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              THE PLEDGELOCK ARCHITECTURE
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Confidence, built into
              <br />
              every transaction<span className="text-accent">.</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-[1.7] text-dim">
            Two deterministic fraud gates plus an immutable custody ledger protect commodity
            lenders from double-pledging and receipt alteration.
          </p>
        </div>

        <div className="grid grid-cols-1 border border-line bg-surface md:grid-cols-3">
          {[
            {
              num: '01 / PARTIAL UNIQUE INDEX',
              title: 'MongoDB E11000 Interlock',
              desc: 'A partial unique index on active and in-flight pledges guarantees at the MongoDB storage engine level that a receipt can hold only one encumbrance.',
              foot: 'ONE RECEIPT. ONE LIEN.',
              icon: Blocks,
            },
            {
              num: '02 / SHA-256 FINGERPRINTING',
              title: 'Canonical Receipt Digest',
              desc: 'Deterministic SHA-256 hashing and ed25519 verification catch any post-issuance field tampering with 409 RECEIPT_HASH_MISMATCH.',
              foot: 'VERIFY AT ISSUANCE & PLEDGE',
              icon: Fingerprint,
            },
            {
              num: '03 / CUSTODY CHAIN',
              title: 'Hash-Linked Audit Trail',
              desc: 'Every mint, custody confirmation, 4-eyes approval, blocked double-pledge, and release links prevHash → hash for offline CLI auditing.',
              foot: 'VERIFY FULL CHAIN',
              icon: GitCommitHorizontal,
            },
          ].map((col, idx) => {
            const Icon = col.icon;
            return (
              <article
                key={col.num}
                className={`p-6 ${
                  idx < 2 ? 'border-b border-line md:border-r md:border-b-0' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[9px] tracking-[0.07em] text-subtle">
                    {col.num}
                  </span>
                </div>
                <h3 className="mt-6 text-base font-semibold tracking-tight text-ink">
                  {col.title}
                </h3>
                <p className="mt-2.5 min-h-[60px] text-xs leading-[1.65] text-dim">
                  {col.desc}
                </p>
                <div className="mt-6 flex items-center justify-between border-t border-line pt-4 font-mono text-[9px] tracking-[0.07em] text-dim">
                  <span>{col.foot}</span>
                  <ArrowUpRight className="h-4 w-4 text-accent" />
                </div>
              </article>
            );
          })}
        </div>

        {/* Mechanism Code Block */}
        <div className="mt-6 grid grid-cols-1 items-center gap-8 border border-line bg-surface p-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="font-mono text-[9px] tracking-[0.1em] text-accent">
              THE MECHANISM
            </div>
            <h3 className="mt-2 text-xl font-semibold tracking-tight text-ink">
              Enforcement is five lines of schema. Everything else is product.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-dim">
              Application-level read-then-write checks race under concurrent submissions.
              MongoDB&apos;s partial unique index rejects duplicates atomically at write time.
            </p>
          </div>
          <div className="lg:col-span-7">
            <CodeBlock language="typescript" code={UNIQUE_INDEX_CODE} />
          </div>
        </div>
      </section>

      {/* Bottom Emerald CTA */}
      <section className="mx-auto w-[min(1380px,calc(100%-40px))] pb-14 lg:w-[min(1380px,calc(100%-96px))]">
        <div className="flex flex-col items-start justify-between gap-5 border border-accent/25 bg-cta-bg p-8 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <Sparkles className="h-3.5 w-3.5" /> READY FOR LIVE VERIFICATION
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
              Watch a pledge fail in 30 seconds.
            </h2>
            <p className="mt-1.5 text-xs text-dim">
              Enter as Lender, Warehouse, or Auditor — trigger E11000 double-pledge blocking and
              export a verifiable Proof Pack.
            </p>
          </div>
          <Link to={demoTarget}>
            <Button size="lg">
              Open live demo <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto flex min-h-[65px] flex-col justify-between gap-4 border-t border-line bg-canvas/90 px-5 py-5 text-[10px] text-subtle sm:flex-row sm:items-center lg:px-12">
        <div className="flex items-center gap-3">
          <ShieldEllipsis className="h-4 w-4 text-dim" />
          <strong className="text-dim">PLEDGELOCK</strong>
          <span>© 2026 PledgeLock</span>
          <span className="text-line-strong">/</span>
          <span>Collateral integrity infrastructure.</span>
        </div>
        <div className="flex items-center gap-6 font-mono text-[9px]">
          <Link to="/docs" className="hover:text-ink">
            DOCS
          </Link>
          <Link to="/verify" className="hover:text-ink">
            VERIFY
          </Link>
          <a
            href="https://github.com/ritika-vishwa/PledgeLock"
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink"
          >
            GITHUB
          </a>
        </div>
      </footer>
    </div>
  );
}
