import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Copy,
  Download,
  FileKey2,
  GitCommitHorizontal,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AppLayout } from '../components/shared/AppLayout';
import { CodeBlock } from '../components/shared/CodeBlock';
import { EmptyState } from '../components/shared/EmptyState';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { HashDisplay } from '../components/shared/HashDisplay';
import { LtvBar } from '../components/shared/LtvBar';
import { ProofPackModal } from '../components/shared/ProofPackModal';
import { StatusChip } from '../components/shared/StatusChip';
import { TimelineEvent } from '../components/shared/TimelineEvent';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { DropdownMenu } from '../components/ui/dropdown';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn, formatDateTime, formatINR } from '../lib/design';

type TabKey = 'overview' | 'chain' | 'pledges' | 'flags' | 'signature';

export default function ReceiptDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'overview';
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [proofOpen, setProofOpen] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as TabKey | null;
    if (
      paramTab &&
      ['overview', 'chain', 'pledges', 'flags', 'signature'].includes(paramTab)
    ) {
      setTab(paramTab);
    }
  }, [searchParams]);

  const detailQuery = useQuery({
    queryKey: ['receipt', id],
    queryFn: () => api.getReceiptDetail(id),
    enabled: Boolean(id),
  });

  const verifyQuery = useQuery({
    queryKey: ['receipt', id, 'verify'],
    queryFn: () => api.verifyReceipt(id),
    enabled: Boolean(id),
  });

  const switchTab = (next: TabKey) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const detail = detailQuery.data;
  const verify = verifyQuery.data;

  const copyFingerprint = async () => {
    if (!detail?.receipt.receiptFingerprint) return;
    try {
      await navigator.clipboard.writeText(detail.receipt.receiptFingerprint);
    } catch {
      // Ignore
    }
  };

  return (
    <AppLayout>
      {detailQuery.isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-10 w-96" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : detailQuery.isError ? (
        <ErrorBanner error={toApiError(detailQuery.error)} />
      ) : detail ? (
        <>
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2.5 flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                <span className="h-px w-4 bg-accent" />
                WORKSPACE / RECEIPT DETAIL
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-mono text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
                  {detail.receipt.receiptNumber}
                  <span className="text-accent">.</span>
                </h1>
                <StatusChip status={detail.receipt.status} />
              </div>
              <p className="mt-2 text-xs text-dim">
                {detail.receipt.commodity} · {detail.receipt.quantityMT} MT ·{' '}
                {detail.receipt.warehouseLocation}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user?.role === 'lender' &&
                (detail.receipt.status === 'available' || detail.receipt.status === 'released') && (
                  <Link to={`/pledges/new?receiptId=${detail.receipt.receiptNumber}`}>
                    <Button>
                      {detail.receipt.status === 'released'
                        ? 'Re-Pledge Receipt'
                        : 'Request Pledge'}
                    </Button>
                  </Link>
                )}

              {user?.role === 'lender' &&
                (detail.receipt.status === 'pledged' || detail.receipt.status === 'in_flight') && (
                  <>
                    <Link to={`/pledges/new?receiptId=${detail.receipt.receiptNumber}`}>
                      <Button variant="danger">Test 2nd Pledge (E11000)</Button>
                    </Link>
                    {detail.receipt.activePledge && (
                      <Link to={`/pledges/${detail.receipt.activePledge._id}`}>
                        <Button variant="secondary">Open Active Pledge →</Button>
                      </Link>
                    )}
                  </>
                )}

              {user?.role === 'warehouse' &&
                (() => {
                  const requested = detail.pledges.find((p) => p.status === 'requested');
                  return requested ? (
                    <Link to={`/pledges/${requested._id}`}>
                      <Button>Confirm Physical Custody →</Button>
                    </Link>
                  ) : null;
                })()}

              {user?.role === 'auditor' && (
                <Button onClick={() => setProofOpen(true)}>
                  <Download className="h-4 w-4" />
                  Export Proof Pack
                </Button>
              )}

              <DropdownMenu
                label="More actions"
                items={[
                  {
                    label: 'Verify cryptography',
                    icon: <ShieldCheck className="h-4 w-4 text-accent" />,
                    onClick: () => {
                      void verifyQuery.refetch();
                      switchTab('signature');
                    },
                  },
                  {
                    label: 'Export Proof Pack',
                    icon: <Download className="h-4 w-4 text-accent" />,
                    onClick: () => setProofOpen(true),
                  },
                  {
                    label: 'Copy fingerprint',
                    icon: <Copy className="h-4 w-4 text-dim" />,
                    onClick: () => void copyFingerprint(),
                  },
                ]}
              />
            </div>
          </div>

          <div
            role="tablist"
            className="mb-6 flex gap-6 overflow-x-auto border-b border-line bg-subnav px-4"
          >
            {(
              [
                ['overview', '01', 'Overview'],
                ['chain', '02', `Custody chain (${detail.events.length})`],
                ['pledges', '03', `Pledges (${detail.pledges.length})`],
                ['flags', '04', `Flags (${detail.flags.length})`],
                ['signature', '05', 'Signature'],
              ] as Array<[TabKey, string, string]>
            ).map(([key, num, label]) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={tab === key}
                onClick={() => switchTab(key)}
                className={cn(
                  'flex items-center gap-2 border-b py-3.5 text-xs font-semibold whitespace-nowrap transition-colors',
                  tab === key
                    ? 'border-accent text-ink'
                    : 'border-transparent text-dim hover:text-ink',
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[9px]',
                    tab === key ? 'text-accent' : 'text-subtle',
                  )}
                >
                  {num}
                </span>
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <Card>
                <CardContent className="p-0">
                  <dl className="divide-y divide-line">
                    {[
                      ['COMMODITY', detail.receipt.commodity],
                      ['QUANTITY', `${detail.receipt.quantityMT} MT`],
                      ['WAREHOUSE', detail.receipt.warehouseLocation],
                      ['ISSUER', detail.receipt.issuerName],
                      ['ISSUE DATE', formatDateTime(detail.receipt.issuedAt)],
                      ['DECLARED VALUE', formatINR(detail.receipt.declaredValueINR)],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <dt className="font-mono text-[9px] tracking-[0.07em] text-subtle">
                          {k}
                        </dt>
                        <dd className="text-xs font-semibold text-ink">{v}</dd>
                      </div>
                    ))}
                    <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center">
                      <dt className="font-mono text-[9px] tracking-[0.07em] text-subtle">
                        CURRENT STATUS
                      </dt>
                      <dd>
                        <StatusChip status={detail.receipt.status} />
                      </dd>
                    </div>
                    {detail.receipt.activePledge && (
                      <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center">
                        <dt className="font-mono text-[9px] tracking-[0.07em] text-subtle">
                          ACTIVE LTV
                        </dt>
                        <dd className="w-full max-w-xs">
                          <LtvBar value={detail.receipt.activePledge.ltvPercent} />
                        </dd>
                      </div>
                    )}
                    <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center">
                      <dt className="font-mono text-[9px] tracking-[0.07em] text-subtle">
                        SHA-256 FINGERPRINT
                      </dt>
                      <dd>
                        <HashDisplay hash={detail.receipt.receiptFingerprint} />
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              {detail.receipt.activePledge && (
                <Card className="border-accent/30">
                  <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div>
                      <div className="font-mono text-[9px] tracking-[0.09em] text-accent">
                        CURRENT ENCUMBRANCE
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-ink">
                        {detail.receipt.activePledge.lenderOrgName} ·{' '}
                        {formatINR(detail.receipt.activePledge.amountINR)}
                      </h3>
                      <p className="mt-1 text-xs text-dim">
                        Maker: {detail.receipt.activePledge.makerName} · Pledged{' '}
                        {formatDateTime(detail.receipt.activePledge.pledgedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusChip status={detail.receipt.activePledge.status} />
                      <Link to={`/pledges/${detail.receipt.activePledge._id}`}>
                        <Button size="sm" variant="secondary">
                          Open Pledge →
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {tab === 'chain' && (
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1fr_300px]">
              <Card>
                <div className="flex items-center justify-between border-b border-line px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                      <GitCommitHorizontal className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-ink">Chain of custody</h2>
                      <p className="text-xs text-dim">
                        Cryptographic block timeline for {detail.receipt.receiptNumber}
                      </p>
                    </div>
                  </div>
                  <StatusChip
                    status={detail.verification.chainVerification.valid ? 'verified' : 'TAMPERED'}
                  />
                </div>
                <CardContent className="p-6">
                  <div className="relative pl-0 before:absolute before:top-4 before:bottom-4 before:left-[14px] before:border-l before:border-dashed before:border-line-strong">
                    {detail.events.map((ev) => (
                      <TimelineEvent
                        key={ev._id}
                        event={ev}
                        broken={
                          !detail.verification.chainVerification.valid &&
                          detail.verification.chainVerification.brokenAtSequence === ev.sequence
                        }
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>

              <aside className="space-y-3.5">
                <Card className="p-5">
                  <span className="flex h-9 w-9 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div className="mt-5 font-mono text-[9px] tracking-[0.1em] text-subtle">
                    CHAIN SUMMARY
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-ink">
                    {detail.verification.chainVerification.valid
                      ? '✓ Chain intact.'
                      : `✗ Broken at #${detail.verification.chainVerification.brokenAtSequence}`}
                  </h3>
                  <p className="mt-2 text-[11px] leading-relaxed text-dim">
                    {detail.verification.chainVerification.valid
                      ? `Verified ${detail.verification.chainVerification.checkedCount} linked custody blocks from genesis.`
                      : 'Hash link verification failed.'}
                  </p>
                  <div className="mt-4 flex justify-between border-t border-line pt-3.5 font-mono text-[9px]">
                    <span className="text-subtle">RECEIPT</span>
                    <strong className="text-ink">{detail.receipt.receiptNumber}</strong>
                  </div>
                  <div className="mt-3 flex justify-between border-t border-line pt-3.5 font-mono text-[9px]">
                    <span className="text-subtle">EVENTS</span>
                    <strong className="text-ink">
                      {String(detail.events.length).padStart(2, '0')} BLOCKS
                    </strong>
                  </div>
                </Card>

                <div className="flex gap-2.5 border border-accent/25 bg-accent/[0.06] p-4 text-accent">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <p className="text-[11px] leading-relaxed text-dim">
                    Export a Proof Pack to verify this exact chain offline using{' '}
                    <code className="font-mono text-ink">verify-proofpack.js</code>.
                  </p>
                </div>
              </aside>
            </div>
          )}

          {tab === 'pledges' && (
            <Card>
              <CardContent className="p-0">
                {detail.pledges.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={FileKey2}
                      title="No pledges against this receipt"
                      description="This receipt has never been pledged."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left">
                      <thead>
                        <tr className="bg-panel font-mono text-[9px] tracking-[0.05em] text-subtle uppercase">
                          <th className="px-5 py-3.5">Lender</th>
                          <th className="px-5 py-3.5">Amount</th>
                          <th className="px-5 py-3.5">LTV</th>
                          <th className="px-5 py-3.5">Workflow State</th>
                          <th className="px-5 py-3.5">Date</th>
                          <th className="px-5 py-3.5 text-right">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line text-xs">
                        {detail.pledges.map((p) => (
                          <tr key={p._id} className="hover:bg-ink/[0.02]">
                            <td className="px-5 py-4 font-medium text-ink">{p.lenderOrgName}</td>
                            <td className="px-5 py-4 font-mono text-[11px]">
                              {formatINR(p.amountINR)}
                            </td>
                            <td className="w-36 px-5 py-4">
                              <LtvBar value={p.ltvPercent} />
                            </td>
                            <td className="px-5 py-4">
                              <StatusChip status={p.status} />
                            </td>
                            <td className="px-5 py-4 font-mono text-[10px] text-dim">
                              {formatDateTime(p.pledgedAt)}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <Link
                                to={`/pledges/${p._id}`}
                                className="text-xs font-semibold text-accent hover:underline"
                              >
                                View pledge →
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {tab === 'flags' && (
            <div className="space-y-4">
              {detail.flags.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No fraud flags on this receipt"
                  description="No double-pledge attempts or hash mismatches have been recorded."
                />
              ) : (
                detail.flags.map((flag) => {
                  const d = flag.detail ?? {};
                  const prior = d.priorPledge as Record<string, unknown> | undefined;
                  return (
                    <Card key={flag._id} className="border-[#f43f5e]/40 bg-[#f43f5e]/[0.06]">
                      <CardContent className="space-y-4 p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <ShieldAlert className="h-5 w-5 text-[#f43f5e]" />
                            <StatusChip status={flag.type} />
                          </div>
                          <span className="font-mono text-[10px] text-dim">
                            {formatDateTime(flag.timestamp)}
                          </span>
                        </div>

                        <div className="text-xs text-dim">
                          Actor: <strong className="text-ink">{flag.actorName}</strong>
                          {flag.lenderOrgName ? ` (${flag.lenderOrgName})` : ''}
                        </div>

                        {flag.type === 'RECEIPT_HASH_MISMATCH' && (
                          <div className="grid grid-cols-1 gap-4 border border-[#f43f5e]/25 bg-code p-4 sm:grid-cols-2">
                            <div>
                              <div className="mb-1.5 font-mono text-[9px] text-subtle uppercase">
                                Expected SHA-256 Fingerprint
                              </div>
                              <HashDisplay
                                hash={String(d.expected_fingerprint ?? '')}
                                truncate={false}
                              />
                            </div>
                            <div>
                              <div className="mb-1.5 font-mono text-[9px] text-subtle uppercase">
                                Actual Computed Fingerprint
                              </div>
                              <HashDisplay
                                hash={String(d.actual_fingerprint ?? '')}
                                truncate={false}
                              />
                            </div>
                          </div>
                        )}

                        {flag.type === 'DOUBLE_PLEDGE_ATTEMPT' && prior && (
                          <div className="grid grid-cols-1 gap-3 border border-[#f43f5e]/25 bg-code p-4 sm:grid-cols-3">
                            <div>
                              <div className="font-mono text-[9px] text-subtle uppercase">
                                Prior Pledge Lender
                              </div>
                              <div className="mt-1 text-xs font-semibold text-ink">
                                {String(prior.lenderOrgName ?? '—')}
                              </div>
                            </div>
                            <div>
                              <div className="font-mono text-[9px] text-subtle uppercase">
                                Prior Loan Amount
                              </div>
                              <div className="mt-1 font-mono text-xs text-ink">
                                {formatINR(Number(prior.amount ?? 0))}
                              </div>
                            </div>
                            <div>
                              <div className="font-mono text-[9px] text-subtle uppercase">
                                Prior Pledged At
                              </div>
                              <div className="mt-1 font-mono text-[11px] text-ink">
                                {formatDateTime(String(prior.pledged_at ?? ''))}
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {tab === 'signature' && (
            <div className="space-y-4">
              {verifyQuery.isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : verify ? (
                <>
                  <div
                    className={cn(
                      'flex flex-col justify-between gap-4 border p-6 sm:flex-row sm:items-center',
                      verify.signatureValid && verify.fingerprintValid && verify.chainVerification.valid
                        ? 'border-accent/35 bg-accent/[0.08]'
                        : 'border-[#f43f5e]/40 bg-[#f43f5e]/[0.08]',
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {verify.signatureValid && verify.fingerprintValid ? (
                        <CheckCircle2 className="h-7 w-7 text-accent" />
                      ) : (
                        <XCircle className="h-7 w-7 text-[#f43f5e]" />
                      )}
                      <div>
                        <h2 className="text-xl font-semibold text-ink">
                          {verify.signatureValid ? '✅ Verified' : '❌ Signature invalid'}
                        </h2>
                        <p className="text-xs text-dim">
                          Cryptographic proof anchored by warehouse ed25519 keypair and SHA-256.
                        </p>
                      </div>
                    </div>

                    <Button onClick={() => setProofOpen(true)}>
                      <Download className="h-4 w-4" />
                      Export Proof Pack
                    </Button>
                  </div>

                  <Card>
                    <CardContent className="divide-y divide-line p-0">
                      {[
                        {
                          label: '✓ Signature valid',
                          ok: verify.signatureValid,
                          sub: 'ed25519 SPKI verification against issuer public key',
                        },
                        {
                          label: '✓ Fingerprint matches canonical bytes',
                          ok: verify.fingerprintValid,
                          sub: 'Canonical SHA-256 digest reproduces stored receiptFingerprint',
                        },
                        {
                          label: '✓ Chain intact',
                          ok: verify.chainVerification.valid,
                          sub: `${verify.chainVerification.checkedCount} custody blocks verified from genesis`,
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-4 px-5 py-4"
                        >
                          <div>
                            <div className="text-xs font-semibold text-ink">{row.label}</div>
                            <div className="mt-0.5 text-[11px] text-dim">{row.sub}</div>
                          </div>
                          <StatusChip status={row.ok ? 'verified' : 'TAMPERED'} />
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="space-y-4 p-5">
                      <div>
                        <div className="mb-1.5 font-mono text-[9px] tracking-[0.08em] text-subtle uppercase">
                          Warehouse ed25519 Public Key (SPKI Base64)
                        </div>
                        <HashDisplay hash={verify.publicKey} truncate={false} />
                      </div>

                      <div>
                        <div className="mb-1.5 font-mono text-[9px] tracking-[0.08em] text-subtle uppercase">
                          Canonical Receipt Payload
                        </div>
                        <CodeBlock
                          language="json"
                          code={JSON.stringify(verify.canonicalPayload, null, 2)}
                        />
                      </div>

                      <div>
                        <div className="mb-1.5 font-mono text-[9px] tracking-[0.08em] text-subtle uppercase">
                          Offline CLI Verification Instructions
                        </div>
                        <CodeBlock
                          language="shell"
                          code={`# 1. Export proofpack-${verify.receiptNumber}.json from PledgeLock\n# 2. Download verify-proofpack.js from /verify-proofpack.js\nnode verify-proofpack.js proofpack-${verify.receiptNumber}.json`}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : null}
            </div>
          )}

          <ProofPackModal
            open={proofOpen}
            onClose={() => setProofOpen(false)}
            defaultReceiptNumber={detail.receipt.receiptNumber}
          />
        </>
      ) : null}
    </AppLayout>
  );
}
