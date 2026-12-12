import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpDown,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../components/shared/AppLayout';
import { EmptyState } from '../components/shared/EmptyState';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { LtvBar } from '../components/shared/LtvBar';
import { PageHeader } from '../components/shared/PageHeader';
import { StatCard } from '../components/shared/StatCard';
import { StatusChip } from '../components/shared/StatusChip';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Modal } from '../components/ui/modal';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { daysSince, formatCrores, formatDateTime, formatINR } from '../lib/design';
import type { ApiErrorShape, Pledge } from '../types/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [sortBy, setSortBy] = useState<'ltv' | 'amount'>('ltv');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [releaseTarget, setReleaseTarget] = useState<Pledge | null>(null);
  const [actionError, setActionError] = useState<ApiErrorShape | null>(null);

  const pledgesQuery = useQuery({
    queryKey: ['pledges', 'dashboard', sortBy, order, page],
    queryFn: () => api.listPledges({ sortBy, order, page, limit: 10 }),
  });

  const activeAllQuery = useQuery({
    queryKey: ['pledges', 'active-summary'],
    queryFn: () => api.listPledges({ status: 'active', limit: 50 }),
  });

  const pendingQuery = useQuery({
    queryKey: ['pledges', 'pending-summary'],
    queryFn: () => api.listPledges({ limit: 50 }),
  });

  const flagsQuery = useQuery({
    queryKey: ['audit', 'flags', 'recent'],
    queryFn: () => api.listFlags(),
  });

  const releaseMutation = useMutation({
    mutationFn: (pledgeId: string) => api.releasePledge(pledgeId),
    onSuccess: async () => {
      setReleaseTarget(null);
      setActionError(null);
      await queryClient.invalidateQueries();
    },
    onError: (err) => setActionError(toApiError(err)),
  });

  const activePledges = activeAllQuery.data?.pledges ?? [];
  const allPledges = pendingQuery.data?.pledges ?? [];
  const totalCollateralValue = activePledges.reduce(
    (sum, p) => sum + (p.receipt?.declaredValueINR ?? p.amountINR),
    0,
  );
  const avgLtv = activePledges.length
    ? Math.round(activePledges.reduce((s, p) => s + p.ltvPercent, 0) / activePledges.length)
    : 0;
  const nearBreachCount = activePledges.filter((p) => p.ltvPercent >= 65).length;

  const pendingMyAction = allPledges.filter(
    (p) =>
      p.status === 'verified' ||
      (p.status === 'custody_confirmed' && p.makerUserId !== user?.id) ||
      p.status === 'requested',
  );

  const isCheckerUser =
    user?.email.toLowerCase().includes('checker') ||
    user?.name.toLowerCase().includes('checker');

  const getPendingActionLabel = (p: Pledge): { label: string; awaitsOtherRole: boolean } => {
    if (p.status === 'requested') {
      return { label: 'Awaiting Warehouse', awaitsOtherRole: true };
    }
    if (p.status === 'custody_confirmed') {
      return {
        label: p.makerUserId === user?.id ? 'Awaiting Checker' : '4-Eyes Verify →',
        awaitsOtherRole: p.makerUserId === user?.id,
      };
    }
    return {
      label: isCheckerUser ? 'Disburse & Activate →' : 'Disburse / View →',
      awaitsOtherRole: false,
    };
  };

  const pagedActive = (pledgesQuery.data?.pledges ?? []).filter((p) => p.status === 'active');
  const recentFlags = (flagsQuery.data?.flags ?? []).slice(0, 5);
  const loading = pledgesQuery.isLoading || activeAllQuery.isLoading;

  const toggleSort = (field: 'ltv' | 'amount') => {
    if (sortBy === field) {
      setOrder((o) => (o === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setOrder('desc');
    }
  };

  const chartData = activePledges.map((p) => ({
    name: p.receiptNumber,
    ltv: p.ltvPercent,
  }));

  return (
    <AppLayout>
      <PageHeader
        eyebrow="WORKSPACE / LENDER PORTFOLIO"
        title="Lender Portfolio"
        description="Monitor active warehouse liens, 4-eyes pending approvals, and real-time fraud flags."
        actions={
          <Link to="/pledges/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Pledge Request
            </Button>
          </Link>
        }
      />

      {actionError && (
        <div className="mb-6">
          <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : (
          <>
            <StatCard
              label="ACTIVE PLEDGES"
              value={String(activePledges.length).padStart(2, '0')}
              delta="Protected by E11000"
              trend="up"
            />
            <StatCard
              label="COLLATERAL LOCKED"
              value={formatCrores(totalCollateralValue)}
              delta="Underlying e-NWR value"
              trend="up"
            />
            <StatCard
              label="AVERAGE LTV"
              value={`${avgLtv}%`}
              delta="Policy ceiling: 75%"
              trend={avgLtv > 68 ? 'down' : 'neutral'}
            />
            <StatCard
              label="APPROACHING LTV BREACH"
              value={String(nearBreachCount).padStart(2, '0')}
              delta="LTV >= 65% watch"
              trend={nearBreachCount > 0 ? 'down' : 'neutral'}
            />
          </>
        )}
      </div>

      {!loading && chartData.length > 0 && (
        <Card className="mt-3.5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Active Lien LTV Distribution (%)
              </h2>
              <p className="text-xs text-dim">Across encumbered warehouse receipts</p>
            </div>
            <span className="font-mono text-[9px] text-subtle">LTV TELEMETRY</span>
          </CardHeader>
          <CardContent className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#777780" fontSize={11} />
                <YAxis stroke="#777780" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--pl-panel)',
                    borderColor: 'var(--pl-line)',
                    borderRadius: '0px',
                    color: 'var(--pl-ink)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="ltv" fill="var(--pl-accent)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card className="mt-3.5">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">In-flight pledges &amp; approvals</h2>
            <p className="text-xs text-dim">
              Track warehouse custody sign-off, 4-eyes checker verification, and final disbursement
            </p>
          </div>
          <span className="font-mono text-[9px] text-subtle">01 / QUEUE</span>
        </CardHeader>
        <CardContent className="p-0">
          {pendingQuery.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : pendingMyAction.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={CheckCircle2}
                title="No pledges pending action"
                description="All in-flight pledges have either completed disbursement or await another role."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="bg-panel font-mono text-[9px] tracking-[0.05em] text-subtle uppercase">
                    <th className="px-5 py-3.5">Receipt</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">LTV</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Days Pending</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-xs">
                  {pendingMyAction.map((p) => (
                    <tr key={p._id} className="hover:bg-ink/[0.02]">
                      <td className="px-5 py-4 font-mono text-[11px] text-ink">
                        {p.receiptNumber}
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px] tabular-nums">
                        {formatINR(p.amountINR)}
                      </td>
                      <td className="w-40 px-5 py-4">
                        <LtvBar value={p.ltvPercent} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusChip status={p.status} />
                      </td>
                      <td className="px-5 py-4 font-mono text-[11px] text-dim">
                        {daysSince(p.pledgedAt)}d
                      </td>
                      <td className="px-5 py-4 text-right">
                        {(() => {
                          const action = getPendingActionLabel(p);
                          return (
                            <Link to={`/pledges/${p._id}`}>
                              <Button
                                size="sm"
                                variant={action.awaitsOtherRole ? 'secondary' : 'primary'}
                              >
                                {action.label}
                              </Button>
                            </Link>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-3.5">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Active pledges</h2>
            <p className="text-xs text-dim">
              Enforced under MongoDB partial unique index · sortable by LTV and Amount
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => toggleSort('ltv')}>
              <ArrowUpDown className="h-3.5 w-3.5" />
              Sort LTV ({sortBy === 'ltv' ? order : '—'})
            </Button>
            <Button size="sm" variant="secondary" onClick={() => toggleSort('amount')}>
              <ArrowUpDown className="h-3.5 w-3.5" />
              Sort Amount ({sortBy === 'amount' ? order : '—'})
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {pledgesQuery.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : pagedActive.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Unlock}
                title="No active pledges"
                description="Request a new collateral pledge against an available warehouse receipt."
                action={
                  <Link to="/pledges/new">
                    <Button size="sm">Create Pledge Request</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left">
                  <thead>
                    <tr className="bg-panel font-mono text-[9px] tracking-[0.05em] text-subtle uppercase">
                      <th className="px-5 py-3.5">Receipt</th>
                      <th className="px-5 py-3.5">Commodity</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">LTV</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Days Held</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs">
                    {pagedActive.map((p) => (
                      <tr key={p._id} className="hover:bg-ink/[0.02]">
                        <td className="px-5 py-4 font-mono text-[11px]">
                          <Link
                            to={`/receipts/${p.receiptNumber}`}
                            className="text-accent hover:underline"
                          >
                            {p.receiptNumber}
                          </Link>
                        </td>
                        <td className="px-5 py-4 text-ink">{p.receipt?.commodity ?? '—'}</td>
                        <td className="px-5 py-4 font-mono text-[11px] tabular-nums">
                          {formatINR(p.amountINR)}
                        </td>
                        <td className="w-40 px-5 py-4">
                          <LtvBar value={p.ltvPercent} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusChip status={p.status} />
                        </td>
                        <td className="px-5 py-4 font-mono text-[11px] text-dim">
                          {daysSince(p.pledgedAt)}d
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Link to={`/pledges/${p._id}`}>
                              <Button size="sm" variant="secondary">
                                View
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => setReleaseTarget(p)}
                            >
                              Release
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-line px-5 py-3.5 font-mono text-[10px] text-subtle">
                <span>PAGE {page}</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={(pledgesQuery.data?.pledges.length ?? 0) < 10}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="mt-3.5">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Recent flags</h2>
            <p className="text-xs text-dim">Latest 5 blocked fraud or policy events</p>
          </div>
          <span className="font-mono text-[9px] text-subtle">03 / FLAGS</span>
        </CardHeader>
        <CardContent>
          {flagsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : recentFlags.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No fraud flags recorded"
              description="Any blocked double-pledge or SHA-256 tamper attempt will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {recentFlags.map((flag) => (
                <div
                  key={flag._id}
                  className="flex flex-col justify-between gap-3 border border-line bg-code p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusChip status={flag.type} />
                    <span className="font-mono text-xs font-semibold text-ink">
                      {flag.receiptNumber}
                    </span>
                    <span className="font-mono text-[10px] text-subtle">
                      {formatDateTime(flag.timestamp)}
                    </span>
                  </div>
                  <Link
                    to={`/receipts/${flag.receiptNumber}?tab=flags`}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Inspect Flags Tab →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(releaseTarget)}
        onClose={() => setReleaseTarget(null)}
        title="Release active lien?"
        description={
          releaseTarget
            ? `Releasing pledge on ${releaseTarget.receiptNumber} transitions its status to RELEASED and frees the MongoDB partial unique index slot for future re-pledging.`
            : ''
        }
      >
        <div className="mt-4 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setReleaseTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={releaseMutation.isPending}
            onClick={() => releaseTarget && releaseMutation.mutate(releaseTarget._id)}
          >
            {releaseMutation.isPending ? 'Releasing…' : 'Confirm Release'}
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
