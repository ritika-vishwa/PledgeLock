import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  Eye,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AppLayout } from '../components/shared/AppLayout';
import { EmptyState } from '../components/shared/EmptyState';
import { ErrorBanner } from '../components/shared/ErrorBanner';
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
import type { FlagEventRecord } from '../types/api';

export default function AuditorConsolePage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedFlag, setSelectedFlag] = useState<FlagEventRecord | null>(null);
  const [proofOpen, setProofOpen] = useState(false);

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

  const flagChartData = [
    {
      name: 'Double-Pledge',
      value: flags.filter((f) => f.type === 'DOUBLE_PLEDGE_ATTEMPT').length,
      color: '#f43f5e',
    },
    {
      name: 'Hash Mismatch',
      value: flags.filter((f) => f.type === 'RECEIPT_HASH_MISMATCH').length,
      color: '#f59e0b',
    },
    {
      name: 'LTV Breach',
      value: flags.filter((f) => f.type === 'LTV_POLICY_BREACH').length,
      color: '#10b981',
    },
  ].filter((d) => d.value > 0);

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
              'lg:col-span-8',
              health.brokenCount === 0
                ? 'border-accent/30 bg-accent/[0.06]'
                : 'border-[#f43f5e]/40 bg-[#f43f5e]/[0.06]',
            )}
          >
            <CardContent className="flex flex-col justify-between gap-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {health.brokenCount === 0 ? (
                    <CheckCircle2 className="h-7 w-7 text-accent" />
                  ) : (
                    <XCircle className="h-7 w-7 text-[#f43f5e]" />
                  )}
                  <div>
                    <h2 className="text-xl font-semibold text-ink">
                      {health.brokenCount === 0
                        ? `✓ All ${health.totalReceipts} receipts verified`
                        : `✗ ${health.brokenCount} receipts have broken chains`}
                    </h2>
                    <p className="mt-1 text-xs text-dim">
                      Live verification of SHA-256 fingerprints, ed25519 signatures, and
                      hash-linked custody blocks.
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

          <Card className="lg:col-span-4">
            <CardContent className="flex h-full flex-col justify-between p-5">
              <div className="font-mono text-[9px] tracking-[0.07em] text-subtle uppercase">
                FLAG BREAKDOWN
              </div>
              {flagChartData.length === 0 ? (
                <div className="py-6 text-center text-xs text-dim">
                  No flag events in current filter
                </div>
              ) : (
                <div className="h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={flagChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={30}
                        outerRadius={50}
                        paddingAngle={3}
                      >
                        {flagChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--pl-panel)',
                          borderColor: 'var(--pl-line)',
                          borderRadius: '0px',
                          color: 'var(--pl-ink)',
                          fontSize: '11px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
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
                          onClick={() => setSelectedFlag(flag)}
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
        onClose={() => setSelectedFlag(null)}
        title={`Flag Detail · ${selectedFlag?.receiptNumber ?? ''}`}
        description={selectedFlag?.type.replace(/_/g, ' ')}
        maxWidthClass="max-w-xl"
      >
        {selectedFlag && (
          <div className="space-y-4">
            <pre className="max-h-80 overflow-auto border border-line bg-code p-4 font-mono text-[11px] text-ink">
              {JSON.stringify(selectedFlag, null, 2)}
            </pre>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setSelectedFlag(null)}>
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
