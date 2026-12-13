import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Loader2,
  Maximize2,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AppLayout } from '../components/shared/AppLayout';
import { EmptyState } from '../components/shared/EmptyState';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { IncidentBriefPanel } from '../components/shared/IncidentBriefPanel';
import { PageHeader } from '../components/shared/PageHeader';
import { ProofPackModal } from '../components/shared/ProofPackModal';
import { StatusChip } from '../components/shared/StatusChip';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Input, Select } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { cn, formatDateTime } from '../lib/design';
import type { FlagEventRecord, IncidentBriefResponse } from '../types/api';

interface BenchmarkChart {
  id: string;
  src: string;
  title: string;
  category: string;
  caption: string;
}

const DATASET_CHARTS: readonly BenchmarkChart[] = [
  {
    id: 'loan-exposure-scenario',
    src: '/charts/loan-exposure-by-scenario.png',
    title: 'Requested loan exposure by test scenario',
    category: 'SCENARIO EXPOSURE',
    caption:
      'Clean pledges (~₹205M) and double-pledge attacks (~₹195M) carry comparable credit volume across the 36-receipt benchmark.',
  },
  {
    id: 'attack-share-lender',
    src: '/charts/attack-share-by-lender.png',
    title: 'Requested loan value in attack scenarios by lender',
    category: 'LENDER RISK CONCENTRATION',
    caption:
      'Simulated double-pledge and tamper attempts span 7 major Indian agricultural lenders (57%–80% attack-linked loan share).',
  },
  {
    id: 'tampered-quantities',
    src: '/charts/tampered-quantities.jpeg',
    title: 'Original and altered quantities in tampered warehouse receipts',
    category: 'SHA-256 TAMPER VECTORS',
    caption:
      'Quantifies exact MT inflation on WR-2026-0023 through WR-2026-0030 that triggers 409 RECEIPT_HASH_MISMATCH.',
  },
  {
    id: 'loan-amounts-group',
    src: '/charts/loan-amounts-by-group.png',
    title: 'Requested loan amounts by receipt group',
    category: 'TICKET OVERLAP',
    caption:
      'Attack scenarios intentionally overlap normal ₹10M–₹30M loan sizes so rule-based amount filters cannot spot fraud.',
  },
  {
    id: 'commodity-shares-state',
    src: '/charts/commodity-shares-by-state.png',
    title: 'Commodity shares of stored agricultural stocks by state',
    category: 'REGIONAL COVERAGE',
    caption:
      'Multi-state WDRA inventory mix across Punjab, Haryana, Madhya Pradesh, Jharkhand, Odisha, Maharashtra, and Uttar Pradesh.',
  },
  {
    id: 'declared-value-mt',
    src: '/charts/declared-value-per-mt.png',
    title: 'Declared value per metric tonne by commodity',
    category: 'VALUATION BASELINE',
    caption:
      'Unit pricing dispersion spanning Sharbati Wheat (₹28k/MT) through Grade-A Turmeric (₹100k/MT).',
  },
];

export default function AuditorConsolePage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedFlag, setSelectedFlag] = useState<FlagEventRecord | null>(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [benchmarksOpen, setBenchmarksOpen] = useState(true);
  const [activeChart, setActiveChart] = useState<BenchmarkChart | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefResult, setBriefResult] = useState<IncidentBriefResponse | null>(null);

  const openFlagModal = (flag: FlagEventRecord) => {
    setBriefResult(null);
    setBriefLoading(false);
    setSelectedFlag(flag);
  };

  const handleGenerateFlagBrief = async () => {
    if (!selectedFlag || briefLoading) return;
    setBriefLoading(true);
    try {
      const detail = (selectedFlag.detail ?? {}) as Record<string, unknown>;
      const prior = (detail.priorPledge ?? {}) as Record<string, unknown>;
      const isDouble = selectedFlag.type === 'DOUBLE_PLEDGE_ATTEMPT';
      const expectedFp =
        typeof detail.expected_fingerprint === 'string' ? detail.expected_fingerprint : undefined;
      const actualFp =
        typeof detail.actual_fingerprint === 'string' ? detail.actual_fingerprint : undefined;
      const result = await api.generateIncidentBrief({
        code: isDouble ? 'DOUBLE_PLEDGE_DETECTED' : selectedFlag.type,
        receiptNumber: selectedFlag.receiptNumber,
        actorName: selectedFlag.actorName,
        existingPledge: isDouble
          ? {
              lenderOrgName:
                typeof prior.lenderOrgName === 'string'
                  ? prior.lenderOrgName
                  : selectedFlag.lenderOrgName,
              amount: typeof prior.amount === 'number' ? prior.amount : undefined,
              pledged_at: typeof prior.pledged_at === 'string' ? prior.pledged_at : undefined,
            }
          : null,
        fieldDiff:
          expectedFp || actualFp
            ? {
                expected_fingerprint: expectedFp,
                actual_fingerprint: actualFp,
              }
            : undefined,
        detail,
        timestamp: selectedFlag.timestamp,
      });
      setBriefResult(result);
    } catch {
      // Endpoint includes deterministic fallback; ignore unexpected network errors cleanly
    } finally {
      setBriefLoading(false);
    }
  };

  const healthQuery = useQuery({
    queryKey: ['audit', 'chain-health'],
    queryFn: () => api.chainHealth(),
  });

  const flagsQuery = useQuery({
    queryKey: ['audit', 'flags', typeFilter, actorFilter, fromDate, toDate],
    queryFn: () =>
      api.listFlags({
        type: typeFilter,
        actor: actorFilter.trim() || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
  });

  const health = healthQuery.data;
  const flags = flagsQuery.data?.flags ?? [];
  const brokenReceipts = health?.receipts.filter((r) => !r.healthy) ?? [];
  const totalBlockedFlags = health?.blockedFlagsCount ?? flagsQuery.data?.total ?? flags.length;

  const flagChartData = [
    {
      name: 'Double-Pledge Attempt',
      value: flags.filter((f) => f.type === 'DOUBLE_PLEDGE_ATTEMPT').length,
      color: '#f43f5e',
    },
    {
      name: 'Receipt Hash Mismatch',
      value: flags.filter((f) => f.type === 'RECEIPT_HASH_MISMATCH').length,
      color: '#f59e0b',
    },
    {
      name: 'LTV Policy Breach',
      value: flags.filter((f) => f.type === 'LTV_POLICY_BREACH').length,
      color: '#10b981',
    },
  ].filter((d) => d.value > 0);
  const totalChartFlags = flagChartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <AppLayout>
      <PageHeader
        eyebrow="WORKSPACE / AUDITOR CONSOLE"
        title="Auditor Console"
        description="Read-only cryptographic chain verification, fraud flag ledger, and Proof Pack export."
        actions={
          <Button onClick={() => setProofOpen(true)}>
            <Download className="h-4 w-4" />
            Generate Proof Pack
          </Button>
        }
      />

      {healthQuery.isError && (
        <div className="mb-6">
          <ErrorBanner error={toApiError(healthQuery.error)} />
        </div>
      )}

      {healthQuery.isLoading ? (
        <Skeleton className="mb-4 h-32 w-full" />
      ) : health ? (
        <div className="mb-4 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          <Card
            className={cn(
              'lg:col-span-7',
              health.brokenCount === 0
                ? 'border-accent/30 bg-accent/[0.06]'
                : 'border-[#f43f5e]/40 bg-[#f43f5e]/[0.06]',
            )}
          >
            <CardContent className="flex flex-col justify-between gap-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {health.brokenCount === 0 ? (
                    <CheckCircle2 className="h-7 w-7 shrink-0 text-accent" />
                  ) : (
                    <XCircle className="h-7 w-7 shrink-0 text-[#f43f5e]" />
                  )}
                  <div>
                    <h2 className="text-xl font-semibold text-ink">
                      {health.brokenCount === 0
                        ? `All ${health.verifiedCount} active receipts verified`
                        : `${health.brokenCount} of ${health.totalReceipts} receipts have broken chains`}
                    </h2>
                    <p className="mt-1 text-xs text-dim">
                      {health.brokenCount === 0
                        ? `SHA-256 fingerprints, ed25519 signatures, and hash-linked custody blocks intact · ${totalBlockedFlags} fraud ${totalBlockedFlags === 1 ? 'attempt' : 'attempts'} blocked and logged.`
                        : `Broken custody links flagged below for statutory audit · ${totalBlockedFlags} fraud ${totalBlockedFlags === 1 ? 'attempt' : 'attempts'} logged.`}
                    </p>
                  </div>
                </div>
                <StatusChip status={health.brokenCount === 0 ? 'verified' : 'TAMPERED'} />
              </div>

              {brokenReceipts.length > 0 && (
                <div className="space-y-2 border-t border-line pt-4">
                  {brokenReceipts.map((b) => (
                    <div
                      key={b.receiptId}
                      className="flex items-center justify-between border border-[#f43f5e]/30 bg-code px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-ink">{b.receiptNumber}</span>
                      <Link
                        to={`/receipts/${b.receiptNumber}?tab=chain`}
                        className="text-[#f43f5e] underline"
                      >
                        Inspect broken chain →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] tracking-[0.07em] text-subtle uppercase">
                  FLAG BREAKDOWN
                </span>
                <span className="font-mono text-[9px] text-dim">
                  {totalChartFlags} MATCHED
                </span>
              </div>
              {flagChartData.length === 0 ? (
                <div className="py-6 text-center text-xs text-dim">
                  No flag events in current filter
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <div className="relative h-36 w-36 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={flagChartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={42}
                          outerRadius={58}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {flagChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const item = payload[0];
                            const val = Number(item.value ?? 0);
                            const pct =
                              totalChartFlags > 0 ? Math.round((val / totalChartFlags) * 100) : 0;
                            return (
                              <div className="border border-line-strong bg-panel px-2.5 py-1.5 font-mono text-[11px] text-ink shadow-md">
                                <div className="font-semibold text-ink">{String(item.name)}</div>
                                <div className="mt-0.5 text-dim">
                                  {val} {val === 1 ? 'event' : 'events'} · {pct}%
                                </div>
                              </div>
                            );
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold tracking-tight text-ink">
                        {totalChartFlags}
                      </span>
                      <span className="font-mono text-[8px] font-semibold tracking-[0.12em] text-subtle uppercase">
                        FLAGS
                      </span>
                    </div>
                  </div>

                  <ul className="w-full flex-1 space-y-2" aria-label="Flag category breakdown">
                    {flagChartData.map((entry) => {
                      const pct =
                        totalChartFlags > 0 ? Math.round((entry.value / totalChartFlags) * 100) : 0;
                      return (
                        <li
                          key={entry.name}
                          className="flex items-center justify-between gap-2 border-b border-line pb-1.5 text-xs last:border-b-0 last:pb-0"
                        >
                          <span className="flex items-center gap-2 text-ink">
                            <span
                              aria-hidden="true"
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: entry.color }}
                            />
                            <span className="truncate">{entry.name}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-dim">
                            <strong className="font-semibold text-ink">{entry.value}</strong>{' '}
                            <span className="text-subtle">({pct}%)</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-ink">Flag ledger</h2>
              <p className="text-xs text-dim">
                Filter fraud attempts by type, date range, and actor
              </p>
            </div>
            <span className="font-mono text-[10px] text-subtle">{flags.length} EVENTS</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by flag type"
            >
              <option value="all">ALL FLAG TYPES</option>
              <option value="DOUBLE_PLEDGE_ATTEMPT">DOUBLE-PLEDGE ATTEMPT</option>
              <option value="RECEIPT_HASH_MISMATCH">RECEIPT HASH MISMATCH</option>
              <option value="LTV_POLICY_BREACH">LTV POLICY BREACH</option>
            </Select>

            <Input
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              placeholder="Filter actor or receipt…"
              aria-label="Filter by actor"
            />

            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From date"
            />

            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To date"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {flagsQuery.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : flags.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={ShieldAlert}
                title="No flag events match your filters"
                description="Adjust the type, actor, or date filters to inspect other fraud blocks."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="bg-panel font-mono text-[9px] tracking-[0.05em] text-subtle uppercase">
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Receipt</th>
                    <th className="px-5 py-3.5">Actor</th>
                    <th className="px-5 py-3.5 text-right">Payload</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-xs">
                  {flags.map((flag) => (
                    <tr key={flag._id} className="hover:bg-ink/[0.02]">
                      <td className="px-5 py-4 font-mono text-[10px] text-dim">
                        {formatDateTime(flag.timestamp)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusChip status={flag.type} />
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px]">
                        <Link
                          to={`/receipts/${flag.receiptNumber}?tab=flags`}
                          className="text-accent hover:underline"
                        >
                          {flag.receiptNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-xs text-ink">
                        {flag.actorName}
                        {flag.lenderOrgName ? ` · ${flag.lenderOrgName}` : ''}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openFlagModal(flag)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect Payload
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(selectedFlag)}
        onClose={() => {
          setSelectedFlag(null);
          setBriefResult(null);
        }}
        title={`Flag Detail · ${selectedFlag?.receiptNumber ?? ''}`}
        description={selectedFlag?.type.replace(/_/g, ' ')}
        maxWidthClass="max-w-xl"
      >
        {selectedFlag && (
          <div className="space-y-4">
            <pre className="max-h-72 overflow-auto border border-line bg-code p-4 font-mono text-[11px] text-ink">
              {JSON.stringify(selectedFlag, null, 2)}
            </pre>

            {/* Featherless AI WDRA Compliance Brief */}
            <div className="space-y-3 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  WDRA COMPLIANCE BRIEF · FEATHERLESS AI
                </span>
                <button
                  type="button"
                  onClick={() => void handleGenerateFlagBrief()}
                  disabled={briefLoading}
                  className="inline-flex items-center gap-1.5 border border-accent/40 bg-accent/10 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-accent transition-colors hover:bg-accent/20 disabled:opacity-60"
                >
                  {briefLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      GENERATING BRIEF...
                    </>
                  ) : (
                    <>
                      <FileText className="h-3.5 w-3.5" />
                      {briefResult ? 'REGENERATE WDRA BRIEF' : 'GENERATE WDRA INCIDENT BRIEF'}
                    </>
                  )}
                </button>
              </div>

              {briefResult && (
                <IncidentBriefPanel
                  result={briefResult}
                  heading="STATUTORY AUDIT SUMMARY"
                  fallback={{
                    incidentCode:
                      selectedFlag.type === 'DOUBLE_PLEDGE_ATTEMPT'
                        ? 'DOUBLE_PLEDGE_DETECTED'
                        : selectedFlag.type,
                    actor: selectedFlag.actorName,
                    receiptId: selectedFlag.receiptNumber,
                    timestamp: selectedFlag.timestamp,
                  }}
                />
              )}
            </div>

            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedFlag(null);
                  setBriefResult(null);
                }}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Dataset Risk & Exposure Benchmarks (Adaption AI 36-Receipt Suite) */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.08em] text-accent">
              <BarChart3 className="h-3.5 w-3.5" />
              DATASET BENCHMARKS · 36 SYNTHETIC INDIAN e-NWRs
            </div>
            <h2 className="mt-1 text-sm font-semibold text-ink">
              Adaption AI Fraud Exposure &amp; Distribution Analytics
            </h2>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => setBenchmarksOpen((prev) => !prev)}
            aria-expanded={benchmarksOpen}
          >
            {benchmarksOpen ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Collapse Charts
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Expand Charts ({DATASET_CHARTS.length})
              </>
            )}
          </Button>
        </CardHeader>

        {benchmarksOpen && (
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {DATASET_CHARTS.map((chart) => (
              <div
                key={chart.id}
                className="flex flex-col justify-between border border-line bg-panel p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] font-semibold tracking-[0.07em] text-accent">
                      {chart.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveChart(chart)}
                      className="inline-flex items-center gap-1 font-mono text-[9px] text-dim transition-colors hover:text-accent"
                      aria-label={`Expand ${chart.title}`}
                    >
                      <Maximize2 className="h-3 w-3" />
                      ZOOM
                    </button>
                  </div>
                  <h3 className="mt-1.5 text-xs font-semibold text-ink">{chart.title}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveChart(chart)}
                  className="mt-3 block overflow-hidden border border-line bg-white p-2 text-left transition-colors hover:border-accent"
                >
                  <img
                    src={chart.src}
                    alt={chart.title}
                    loading="lazy"
                    className="h-44 w-full object-contain"
                  />
                </button>

                <p className="mt-2.5 text-[11px] leading-relaxed text-dim">{chart.caption}</p>
              </div>
            ))}
          </CardContent>
        )}
      </Card>

      <Modal
        open={Boolean(activeChart)}
        onClose={() => setActiveChart(null)}
        title={activeChart?.title ?? ''}
        description={activeChart?.category}
        maxWidthClass="max-w-4xl"
      >
        {activeChart && (
          <div className="space-y-4">
            <div className="border border-line bg-white p-3">
              <img
                src={activeChart.src}
                alt={activeChart.title}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
            <p className="text-xs leading-relaxed text-dim">{activeChart.caption}</p>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setActiveChart(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ProofPackModal
        open={proofOpen}
        onClose={() => setProofOpen(false)}
        defaultReceiptNumber="WR-1042"
      />
    </AppLayout>
  );
}
