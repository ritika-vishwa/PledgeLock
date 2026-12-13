import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, FileCheck2, Landmark, ShieldCheck, Warehouse } from 'lucide-react';
import { ScrollReveal, ScrollScaleFrame } from './ScrollReveal';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type RoleTabId = 'lenders' | 'warehouses' | 'auditors';

interface RoleTabSpec {
  id: RoleTabId;
  code: string;
  label: string;
  title: string;
  subtitle: string;
  icon: typeof Landmark;
  bullets: readonly string[];
  cardHeader: string;
  cardBadge: string;
  statusLine: string;
  statusSubline: string;
  metrics: readonly { key: string; value: string; accent?: boolean }[];
}

const ROLE_TABS: readonly RoleTabSpec[] = [
  {
    id: 'lenders',
    code: '01',
    label: '01 / LENDERS & BANKS',
    title: 'Disburse against verified, single-lien collateral.',
    subtitle:
      'Stop second-bank financing before capital moves. Every sanction passes canonical digest and E11000 interlock gates.',
    icon: Landmark,
    bullets: [
      'Instant pre-disbursement lien checks with sub-25ms finality against the live MongoDB index.',
      'Automated 409 Conflict double-pledge alerts surfacing prior lender, timestamp, and lock reference.',
      'Downloadable cryptographic Proof Packs attached directly to credit committee sanction files.',
    ],
    cardHeader: 'PRE-DISBURSEMENT CHECK',
    cardBadge: 'LIVE GATE',
    statusLine: 'WR-1042 → CLEAR TO LEND (18ms)',
    statusSubline: '0 ACTIVE CONFLICTS · E11000 INDEX READY',
    metrics: [
      { key: 'RECEIPT_ID', value: 'WR-1042' },
      { key: 'CANONICAL_HASH', value: '9f86d081...c55ad015 · MATCH', accent: true },
      { key: 'ACTIVE_LIENS', value: '0 FOUND (SLOT AVAILABLE)', accent: true },
      { key: 'POLICY_DECISION', value: 'APPROVED FOR DISBURSEMENT' },
    ],
  },
  {
    id: 'warehouses',
    code: '02',
    label: '02 / WAREHOUSE OPERATORS',
    title: 'Mint tamper-evident e-NWR receipts at deposit.',
    subtitle:
      'Bind physical commodity stock to deterministic cryptographic bytes from the moment the warehouse gate closes.',
    icon: Warehouse,
    bullets: [
      'One-click digital receipt issuance signing canonical deposit fields at the depository edge.',
      'Canonical SHA-256 fingerprinting catches post-issuance edits to weight, grade, or location.',
      'Real-time release authorization cleanly frees the partial unique index slot upon loan repayment.',
    ],
    cardHeader: 'ISSUANCE RECEIPT',
    cardBadge: 'ed25519 SIGNED',
    statusLine: 'ISSUANCE SEALED · SHA-256 LOCKED',
    statusSubline: 'CUSTODY SEQUENCE #00 · APPEND-ONLY HEAD',
    metrics: [
      { key: 'SIGNING_ALGO', value: 'Ed25519 (RFC 8032)' },
      { key: 'SIGNATURE', value: 'base64:vM9kQ2xP...91zLa08=' },
      { key: 'LIVE_HASH', value: 'sha256:4a9c8e12...f02b7d31', accent: true },
      { key: 'RELEASE_AUTH', value: 'ENABLED UPON LENDER CLEARANCE' },
    ],
  },
  {
    id: 'auditors',
    code: '03',
    label: '03 / AUDITORS & REGULATORS',
    title: 'Verify every custody transition completely offline.',
    subtitle:
      'Eliminate blind trust in operator spreadsheets. Inspect full receipt provenance without live database access.',
    icon: ShieldCheck,
    bullets: [
      'Offline cryptographic verification via verify-proofpack.js using bundled keys and payloads.',
      'Immutable hash-linked custody trails linking minting, pledge, block events, and lien release.',
      'Zero database access required—regulatory teams independently validate exported JSON bundles.',
    ],
    cardHeader: 'OFFLINE AUDIT',
    cardBadge: 'CLI VERIFIED',
    statusLine: 'CHAIN INTEGRITY: 100% VERIFIED',
    statusSubline: 'exit code 0 · verify-proofpack.js',
    metrics: [
      { key: 'SIGNATURE_CHECK', value: '✔ ED25519 VALID', accent: true },
      { key: 'FINGERPRINT_CHECK', value: '✔ CANONICAL BYTES MATCH', accent: true },
      { key: 'CHAIN_LINKS', value: '✔ 6 / 6 BLOCKS INTACT', accent: true },
      { key: 'SERVER_DEPENDENCY', value: 'NONE (AIR-GAPPED CLI)' },
    ],
  },
];

export function StakeholderTabs() {
  const [activeId, setActiveId] = useState<RoleTabId>('lenders');
  const reducedMotion = useReducedMotion();
  const activeTab = ROLE_TABS.find((t) => t.id === activeId) ?? ROLE_TABS[0];
  const ActiveIcon = activeTab.icon;

  return (
    <section
      id="stakeholders"
      aria-label="Stakeholder Workflows"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <ScrollReveal>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              STAKEHOLDER WORKFLOWS
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Built for every side. <span className="text-accent">Of the receipt.</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-[1.7] text-dim">
            Shared deterministic proof across credit desks, physical godowns, and statutory audit
            teams.
          </p>
        </div>
      </ScrollReveal>

      <ScrollScaleFrame>
      {/* Interactive 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Stakeholder roles"
        className="flex flex-wrap border border-b-0 border-line bg-panel/70"
      >
        {ROLE_TABS.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(tab.id)}
              className={`relative px-5 py-3.5 font-mono text-[11px] font-semibold tracking-[0.06em] transition-colors ${
                isActive ? 'text-ink' : 'text-dim hover:text-ink'
              }`}
            >
              <span className="relative z-10">{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="activeRoleTab"
                  transition={{ duration: reducedMotion ? 0 : 0.28, ease: ARCH_EASE }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                />
              )}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-accent/5"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Crossfading Content Panel */}
      <div className="border border-line bg-surface p-6 sm:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab.id}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: ARCH_EASE }}
            className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
          >
            {/* Left Column: 3 Capability Bullets */}
            <div className="lg:col-span-6">
              <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.08em] text-accent">
                <ActiveIcon className="h-4 w-4" />
                <span>WORKFLOW {activeTab.code} / 03</span>
              </div>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {activeTab.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-dim sm:text-sm">
                {activeTab.subtitle}
              </p>

              <ul className="mt-6 space-y-3.5">
                {activeTab.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-3 text-xs leading-relaxed text-ink">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border border-accent/40 bg-accent/10 text-accent">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    <span className="text-dim">{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Column: Monospace Live-Status UI Card */}
            <div className="lg:col-span-6">
              <div className="border border-line bg-surface text-ink">
                <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-3 font-mono text-[10px]">
                  <span className="flex items-center gap-2 tracking-[0.08em] text-dim">
                    <FileCheck2 className="h-3.5 w-3.5 text-accent" />
                    {activeTab.cardHeader}
                  </span>
                  <span className="border border-accent/35 bg-accent/10 px-2 py-0.5 text-[9px] font-semibold tracking-[0.08em] text-accent">
                    {activeTab.cardBadge}
                  </span>
                </div>

                <div className="border-b border-line bg-cta-bg px-4 py-3.5">
                  <div className="font-mono text-xs font-semibold text-accent sm:text-sm">
                    {activeTab.statusLine}
                  </div>
                  <div className="mt-1 font-mono text-[10px] tracking-[0.05em] text-subtle">
                    {activeTab.statusSubline}
                  </div>
                </div>

                <div className="divide-y divide-line">
                  {activeTab.metrics.map((row) => (
                    <div
                      key={row.key}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 font-mono text-[11px]"
                    >
                      <span className="text-subtle">{row.key}</span>
                      <span className={row.accent ? 'font-semibold text-accent' : 'text-ink'}>
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      </ScrollScaleFrame>
    </section>
  );
}
