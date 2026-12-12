import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Database, FileText, Search } from 'lucide-react';
import { AppLayout } from '../components/shared/AppLayout';
import { EmptyState } from '../components/shared/EmptyState';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { HashDisplay } from '../components/shared/HashDisplay';
import { PageHeader } from '../components/shared/PageHeader';
import { StatCard } from '../components/shared/StatCard';
import { StatusChip } from '../components/shared/StatusChip';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input, Select } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatCrores, formatINR } from '../lib/design';

export default function ReceiptsListPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const receiptsQuery = useQuery({
    queryKey: ['receipts', status, search, page],
    queryFn: () =>
      api.listReceipts({ status, search: search.trim() || undefined, page, limit: 12 }),
  });

  const receipts = receiptsQuery.data?.receipts ?? [];
  const kpis = receiptsQuery.data?.kpis;

  return (
    <AppLayout>
      <PageHeader
        eyebrow="WORKSPACE / REGISTRY"
        title="Receipt Registry"
        description="Real-time view of collateral status, SHA-256 fingerprints, and active MongoDB liens."
        actions={
          user?.role === 'warehouse' ? (
            <Link to="/warehouse">
              <Button>Issue Receipt</Button>
            </Link>
          ) : user?.role === 'lender' ? (
            <Link to="/pledges/new">
              <Button>New Pledge Request</Button>
            </Link>
          ) : undefined
        }
      />

      {receiptsQuery.isError && (
        <div className="mb-6">
          <ErrorBanner error={toApiError(receiptsQuery.error)} />
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {receiptsQuery.isLoading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : (
          <>
            <StatCard
              label="COLLATERAL LOCKED"
              value={formatCrores(kpis?.totalCollateralValueINR ?? 0)}
              delta="Across active pledged e-NWRs"
            />
            <StatCard
              label="ACTIVE LIENS"
              value={String(kpis?.activePledges ?? 0).padStart(2, '0')}
              delta="Enforced by partial unique index"
            />
            <StatCard
              label="REGISTERED RECEIPTS"
              value={String(kpis?.totalReceipts ?? 0).padStart(2, '0')}
              delta="Signed with warehouse ed25519"
            />
            <StatCard
              label="FRAUD FLAGS LOGGED"
              value={String(kpis?.flagCount ?? 0).padStart(2, '0')}
              delta="Double-pledges & hash mismatches"
              trend={(kpis?.flagCount ?? 0) > 0 ? 'down' : 'neutral'}
            />
          </>
        )}
      </div>

      {receiptsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <Card>
          <div className="flex flex-col justify-between gap-4 border-b border-line p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-ink">Warehouse receipts</h2>
              <p className="mt-1 text-xs text-dim">
                {user?.role === 'lender'
                  ? 'Search e-NWRs, initiate or test pledge workflows, re-pledge released collateral, and inspect chains'
                  : user?.role === 'warehouse'
                    ? 'Review godown inventory, handle in-flight custody confirmations, and verify fingerprints'
                    : 'Audit cryptographic custody chains, inspect fraud flags, and export offline Proof Packs'}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex items-center border border-line bg-input px-3">
                <Search className="h-4 w-4 text-subtle" />
                <Input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search receipts, commodity, lender…"
                  className="h-[37px] w-56 border-0 bg-transparent px-2.5 text-[11px] focus:outline-none"
                />
                <kbd className="border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-dim">
                  /
                </kbd>
              </div>
              <div className="w-full sm:w-44">
                <Select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  className="h-[37px]"
                  aria-label="Filter by status"
                >
                  <option value="all">ALL STATUSES</option>
                  <option value="available">AVAILABLE</option>
                  <option value="in_flight">IN FLIGHT</option>
                  <option value="pledged">PLEDGED</option>
                  <option value="released">RELEASED</option>
                </Select>
              </div>
            </div>
          </div>

          <CardContent className="p-0">
            {receipts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={FileText}
                  title="No warehouse receipts found"
                  description="Try clearing your search filter or resetting the demo seed."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead>
                    <tr className="bg-panel font-mono text-[9px] tracking-[0.05em] text-subtle uppercase">
                      <th className="px-5 py-3.5">RECEIPT ID</th>
                      <th className="px-5 py-3.5">COMMODITY / WAREHOUSE</th>
                      <th className="px-5 py-3.5">QUANTITY</th>
                      <th className="px-5 py-3.5">VALUATION</th>
                      <th className="px-5 py-3.5">FINGERPRINT</th>
                      <th className="px-5 py-3.5">STATUS</th>
                      <th className="px-5 py-3.5 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-[11px] text-dim">
                    {receipts.map((r) => (
                      <tr key={r._id} className="hover:bg-ink/[0.02]">
                        <td className="px-5 py-4">
                          <span className="flex items-center gap-2 font-mono text-[10px] text-ink whitespace-nowrap">
                            <Database className="h-3.5 w-3.5 text-accent" />
                            {r.receiptNumber}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <strong className="block text-[11px] text-ink">{r.commodity}</strong>
                          <small className="mt-1 block text-[10px] text-subtle">
                            {r.warehouseLocation}
                          </small>
                        </td>
                        <td className="px-5 py-4 font-mono tabular-nums">
                          {r.quantityMT.toLocaleString('en-IN')} MT
                        </td>
                        <td className="px-5 py-4 font-mono text-ink tabular-nums whitespace-nowrap">
                          {formatINR(r.declaredValueINR)}
                        </td>
                        <td className="px-5 py-4">
                          <HashDisplay hash={r.receiptFingerprint} />
                        </td>
                        <td className="px-5 py-4">
                          <StatusChip status={r.status} />
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            {user?.role === 'lender' &&
                              (r.status === 'available' || r.status === 'released') && (
                                <Link
                                  to={`/pledges/new?receiptId=${r.receiptNumber}`}
                                  className="border border-accent/40 bg-accent/10 px-2.5 py-1 font-mono text-[9px] font-semibold text-accent hover:bg-accent/20"
                                >
                                  {r.status === 'released' ? 'Re-Pledge' : 'Pledge'}
                                </Link>
                              )}
                            {user?.role === 'lender' &&
                              (r.status === 'pledged' || r.status === 'in_flight') && (
                                <Link
                                  to={`/pledges/new?receiptId=${r.receiptNumber}`}
                                  className="border border-[#f43f5e]/40 bg-[#f43f5e]/10 px-2.5 py-1 font-mono text-[9px] font-semibold text-[#f43f5e] hover:bg-[#f43f5e]/20"
                                >
                                  Test 2nd Pledge
                                </Link>
                              )}
                            {user?.role === 'warehouse' && r.status === 'in_flight' && (
                              <Link
                                to="/warehouse"
                                className="border border-line-strong bg-panel px-2.5 py-1 font-mono text-[9px] font-semibold text-ink hover:border-accent hover:text-accent"
                              >
                                Confirm Custody
                              </Link>
                            )}
                            <Link
                              to={`/receipts/${r.receiptNumber}`}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent hover:underline"
                            >
                              Inspect Chain <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-line px-5 py-3.5 font-mono text-[9px] tracking-[0.07em] text-subtle">
              <span>SHOWING {receipts.length} RECEIPTS</span>
              <span>PRESS / TO SEARCH · PARTIAL UNIQUE INDEX ACTIVE</span>
            </div>
          </CardContent>
        </Card>
      )}
    </AppLayout>
  );
}
