import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { AppLayout } from '../components/shared/AppLayout';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { HashDisplay } from '../components/shared/HashDisplay';
import { LtvBar } from '../components/shared/LtvBar';
import { PageHeader } from '../components/shared/PageHeader';
import { StatusChip } from '../components/shared/StatusChip';
import { TimelineEvent } from '../components/shared/TimelineEvent';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input, Select } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn, formatDateTime, formatINR } from '../lib/design';
import type { ApiErrorShape } from '../types/api';

const STEPS = [
  { key: 'request', label: 'Request' },
  { key: 'custody', label: 'Custody' },
  { key: 'verify', label: 'Verify' },
  { key: 'disburse', label: 'Disburse' },
  { key: 'active', label: 'Active' },
];

export default function PledgeWorkflowPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, login } = useAuth();

  const isNew = !id;
  const initialReceiptParam = searchParams.get('receiptId') ?? '';

  const [selectedReceipt, setSelectedReceipt] = useState(initialReceiptParam);
  const [amountINR, setAmountINR] = useState('18000000');
  const [simulateTamper, setSimulateTamper] = useState(false);
  const [tamperedQty, setTamperedQty] = useState('');
  const [checklist, setChecklist] = useState({
    goodsPresent: false,
    sealIntact: false,
    quantityMatches: false,
  });
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [releaseOpen, setReleaseOpen] = useState(false);

  const receiptsQuery = useQuery({
    queryKey: ['receipts', 'workflow-select'],
    queryFn: () => api.listReceipts({ limit: 50 }),
    enabled: isNew,
  });

  const pledgeQuery = useQuery({
    queryKey: ['pledge', id],
    queryFn: () => api.getPledge(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (isNew && receiptsQuery.data?.receipts.length && !selectedReceipt) {
      const preferred =
        receiptsQuery.data.receipts.find((r) => r.status === 'available') ??
        receiptsQuery.data.receipts[0];
      setSelectedReceipt(preferred.receiptNumber);
      setAmountINR(String(Math.round(preferred.declaredValueINR * 0.6)));
      setTamperedQty(String(preferred.quantityMT + 250));
    }
  }, [isNew, receiptsQuery.data, selectedReceipt]);

  const activeReceiptObj = isNew
    ? receiptsQuery.data?.receipts.find(
        (r) => r.receiptNumber === selectedReceipt || r._id === selectedReceipt,
      )
    : pledgeQuery.data?.receipt;

  useEffect(() => {
    if (activeReceiptObj && isNew) {
      setTamperedQty(String(activeReceiptObj.quantityMT + 250));
    }
  }, [activeReceiptObj?.receiptNumber, isNew]);

  const createMutation = useMutation({
    mutationFn: () =>
      api.createPledge({
        receiptId: selectedReceipt,
        amountINR: Number(amountINR),
        ...(simulateTamper
          ? { submittedFields: { quantityMT: Number(tamperedQty) } }
          : {}),
      }),
    onSuccess: async (pledge) => {
      setError(null);
      await queryClient.invalidateQueries();
      navigate(`/pledges/${pledge._id}`);
    },
    onError: (err) => setError(toApiError(err)),
  });

  const transitionMutation = useMutation({
    mutationFn: (body: {
      targetStatus: 'custody_confirmed' | 'verified' | 'active';
      checklist?: { goodsPresent: boolean; sealIntact: boolean; quantityMatches: boolean };
    }) => api.transitionPledge(id!, body),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries();
    },
    onError: (err) => setError(toApiError(err)),
  });

  const releaseMutation = useMutation({
    mutationFn: () => api.releasePledge(id!),
    onSuccess: async () => {
      setReleaseOpen(false);
      setError(null);
      await queryClient.invalidateQueries();
    },
    onError: (err) => setError(toApiError(err)),
  });

  const pledge = pledgeQuery.data?.pledge;
  const events = pledgeQuery.data?.events ?? [];
  const maxLtv = pledgeQuery.data?.settings?.maxLtvPercent ?? 75;

  const stepIndex = isNew
    ? 0
    : pledge?.status === 'requested'
      ? 1
      : pledge?.status === 'custody_confirmed'
        ? 2
        : pledge?.status === 'verified'
          ? 3
          : 4;

  const computedLtv =
    activeReceiptObj && Number(amountINR) > 0
      ? Math.round((Number(amountINR) / activeReceiptObj.declaredValueINR) * 100)
      : 0;

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedReceipt) {
      setError({ code: 'VALIDATION_ERROR', message: 'Please select a warehouse receipt.' });
      return;
    }
    if (!Number.isFinite(Number(amountINR)) || Number(amountINR) <= 0) {
      setError({ code: 'VALIDATION_ERROR', message: 'Loan amount must be a positive number.' });
      return;
    }
    createMutation.mutate();
  };

  const quickSwitch = async (email: string) => {
    setError(null);
    await login(email, 'demo1234');
  };

  return (
    <AppLayout>
      <PageHeader
        eyebrow="WORKSPACE / PLEDGE TERMINAL"
        title={isNew ? 'Pledge Terminal' : `Pledge · ${pledge?.receiptNumber ?? ''}`}
        description="5-stage Maker-Warehouse-Checker workflow protected by SHA-256 fingerprinting and MongoDB partial unique index."
        actions={
          pledge && (
            <Link to={`/receipts/${pledge.receiptNumber}`}>
              <Button variant="secondary" size="sm">
                Inspect Receipt →
              </Button>
            </Link>
          )
        }
      />

      <div className="mb-6 grid grid-cols-2 border border-line bg-surface sm:grid-cols-5">
        {STEPS.map((step, idx) => {
          const done = idx < stepIndex || (idx === 4 && pledge?.status === 'active');
          const current = idx === stepIndex && !(idx === 4 && pledge?.status === 'active');
          return (
            <div
              key={step.key}
              className={cn(
                'flex items-center gap-2.5 border-b border-line px-4 py-3.5 sm:border-r sm:border-b-0 sm:last:border-r-0',
                done
                  ? 'bg-accent/[0.08] text-accent'
                  : current
                    ? 'bg-[#f59e0b]/[0.10] text-ink'
                    : 'text-subtle',
              )}
            >
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center font-mono text-[10px] font-bold',
                  done
                    ? 'bg-accent text-accent-contrast'
                    : current
                      ? 'bg-[#f59e0b] text-[#1a1002]'
                      : 'border border-line bg-panel text-subtle',
                )}
              >
                {done ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-[0.06em] uppercase">
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBanner
            error={error}
            incidentContext={{
              receiptNumber: activeReceiptObj?.receiptNumber ?? selectedReceipt,
              actorName: user?.name,
            }}
            onDismiss={() => setError(null)}
          />
        </div>
      )}

      {!isNew && pledgeQuery.isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <div className="space-y-3.5">
          {!isNew && pledge && stepIndex > 0 && (
            <Card className="border-accent/25">
              <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                <div className="flex items-center gap-2 text-accent">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="font-mono text-[10px] font-semibold uppercase">
                    01 · Requested
                  </span>
                  <span className="text-dim">
                    by {pledge.makerName} · {formatINR(pledge.amountINR)} ({pledge.ltvPercent}% LTV)
                  </span>
                </div>
                <span className="font-mono text-[10px] text-subtle">
                  {formatDateTime(pledge.pledgedAt)}
                </span>
              </CardContent>
            </Card>
          )}

          {!isNew && pledge && stepIndex > 1 && pledge.custodyChecklist?.confirmedAt && (
            <Card className="border-accent/25">
              <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                <div className="flex items-center gap-2 text-accent">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="font-mono text-[10px] font-semibold uppercase">
                    02 · Custody Confirmed
                  </span>
                  <span className="text-dim">
                    by {pledge.custodyChecklist.confirmedBy} (Physical + Seal + Qty verified)
                  </span>
                </div>
                <span className="font-mono text-[10px] text-subtle">
                  {formatDateTime(pledge.custodyChecklist.confirmedAt)}
                </span>
              </CardContent>
            </Card>
          )}

          {!isNew && pledge && stepIndex > 2 && pledge.checkerName && (
            <Card className="border-accent/25">
              <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                <div className="flex items-center gap-2 text-accent">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="font-mono text-[10px] font-semibold uppercase">
                    03 · Verified (4-Eyes)
                  </span>
                  <span className="text-dim">
                    by {pledge.checkerName} · ID {pledge.fourEyesId}
                  </span>
                </div>
                <StatusChip status="verified" />
              </CardContent>
            </Card>
          )}

          {stepIndex === 0 && (
            <Card>
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      Step 1 · Submit Pledge Request
                    </h2>
                    <p className="text-xs text-dim">
                      Runs SHA-256 fingerprint check, LTV gate, and MongoDB partial unique index
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[9px] text-subtle">01 / INPUT</span>
              </div>

              <CardContent className="p-6">
                {receiptsQuery.isLoading ? (
                  <Skeleton className="h-56 w-full" />
                ) : (
                  <form onSubmit={handleRequestSubmit} className="space-y-5">
                    <div>
                      <label
                        htmlFor="wf-receipt"
                        className="mb-2 flex justify-between font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                      >
                        <span>Warehouse Receipt</span>
                        <span className="text-subtle">SELECT e-NWR</span>
                      </label>
                      <Select
                        id="wf-receipt"
                        value={selectedReceipt}
                        onChange={(e) => {
                          setSelectedReceipt(e.target.value);
                          setError(null);
                        }}
                      >
                        {receiptsQuery.data?.receipts.map((r) => (
                          <option key={r._id} value={r.receiptNumber}>
                            {r.receiptNumber} — {r.commodity} ({r.quantityMT} MT) [{r.status.toUpperCase()}]
                          </option>
                        ))}
                      </Select>
                    </div>

                    {activeReceiptObj && (
                      <div className="grid grid-cols-1 gap-4 border border-line bg-code p-4 sm:grid-cols-3">
                        <div>
                          <div className="font-mono text-[9px] text-subtle uppercase">
                            Declared Valuation
                          </div>
                          <div className="mt-1 font-mono text-sm font-semibold text-ink">
                            {formatINR(activeReceiptObj.declaredValueINR)}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[9px] text-subtle uppercase">
                            Warehouse
                          </div>
                          <div className="mt-1 text-xs text-ink">
                            {activeReceiptObj.warehouseLocation}
                          </div>
                        </div>
                        <div>
                          <div className="font-mono text-[9px] text-subtle uppercase">
                            Registry Status
                          </div>
                          <div className="mt-1">
                            <StatusChip status={activeReceiptObj.status} />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="wf-amount"
                          className="mb-2 flex justify-between font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                        >
                          <span>Loan Amount</span>
                          <span className="text-subtle">INDIAN RUPEES</span>
                        </label>
                        <Input
                          id="wf-amount"
                          type="number"
                          min={1}
                          value={amountINR}
                          onChange={(e) => setAmountINR(e.target.value)}
                          className="font-mono"
                          required
                        />
                      </div>

                      <div className="flex flex-col justify-end pb-1">
                        <div className="mb-2 flex items-center justify-between text-xs text-dim">
                          <span>Estimated LTV (Limit {maxLtv}%)</span>
                          <span className="font-mono font-semibold text-ink">
                            {computedLtv}%
                          </span>
                        </div>
                        <LtvBar value={computedLtv} limit={maxLtv} showLabel={false} />
                      </div>
                    </div>

                    <div className="border border-line bg-code p-4">
                      <label className="flex items-center gap-3 text-xs text-ink">
                        <input
                          type="checkbox"
                          checked={simulateTamper}
                          onChange={(e) => setSimulateTamper(e.target.checked)}
                          className="h-4 w-4 accent-[#f43f5e]"
                        />
                        <span>
                          Simulate post-issuance quantity tampering (triggers 409 RECEIPT_HASH_MISMATCH)
                        </span>
                      </label>
                      {simulateTamper && (
                        <div className="mt-3 max-w-xs">
                          <Input
                            type="number"
                            value={tamperedQty}
                            onChange={(e) => setTamperedQty(e.target.value)}
                            className="font-mono"
                            aria-label="Tampered quantity MT"
                          />
                        </div>
                      )}
                    </div>

                    {user?.role !== 'lender' && (
                      <div className="flex items-center justify-between border border-[#f59e0b]/35 bg-[#f59e0b]/[0.08] p-3 text-xs text-[#d97706] dark:text-[#f59e0b]">
                        <span>Only a lender user can submit a pledge request.</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void quickSwitch('lender@demo.com')}
                        >
                          Switch to Lender
                        </Button>
                      </div>
                    )}

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full justify-between"
                      disabled={createMutation.isPending || user?.role !== 'lender'}
                    >
                      <span>
                        {createMutation.isPending ? 'Verifying & Submitting…' : 'Submit request'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          )}

          {stepIndex === 1 && pledge && (
            <Card>
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">
                  Step 2 · Warehouse Custody Confirmation
                </h2>
                <p className="mt-1 text-xs text-dim">
                  Only a warehouse custodian can confirm physical presence and transition to
                  CUSTODY_CONFIRMED.
                </p>
              </div>
              <CardContent className="space-y-4 p-6">
                <div className="space-y-2.5">
                  {(
                    [
                      ['goodsPresent', 'Goods physically present in designated bay'],
                      ['sealIntact', 'Tamper-evident warehouse seal intact'],
                      [
                        'quantityMatches',
                        `Quantity matches receipt (${activeReceiptObj?.quantityMT ?? ''} MT)`,
                      ],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-3 border border-line bg-code p-3.5 text-xs text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={checklist[key]}
                        onChange={(e) =>
                          setChecklist((c) => ({ ...c, [key]: e.target.checked }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                {user?.role !== 'warehouse' ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#f59e0b]/35 bg-[#f59e0b]/[0.08] p-4 text-xs text-[#d97706] dark:text-[#f59e0b]">
                    <span>
                      Current role is <strong>{user?.role}</strong>. Warehouse custody sign-off
                      requires a warehouse user.
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void quickSwitch('warehouse@demo.com')}
                    >
                      Switch to Warehouse (Demo)
                    </Button>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <Button
                      disabled={
                        transitionMutation.isPending ||
                        !checklist.goodsPresent ||
                        !checklist.sealIntact ||
                        !checklist.quantityMatches
                      }
                      onClick={() =>
                        transitionMutation.mutate({
                          targetStatus: 'custody_confirmed',
                          checklist,
                        })
                      }
                    >
                      {transitionMutation.isPending ? 'Confirming…' : 'Confirm custody'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {stepIndex === 2 && pledge && (
            <Card>
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">
                  Step 3 · 4-Eyes Checker Verification
                </h2>
                <p className="mt-1 text-xs text-dim">
                  Requires a second lender user different from maker{' '}
                  <strong className="text-ink">{pledge.makerName}</strong>.
                </p>
              </div>
              <CardContent className="space-y-5 p-6">
                <div className="divide-y divide-line border border-line bg-code">
                  {[
                    ['ed25519 signature valid', true],
                    ['Canonical SHA-256 fingerprint matches', true],
                    [
                      `LTV (${pledge.ltvPercent}%) within policy ceiling (${maxLtv}%)`,
                      pledge.ltvPercent <= maxLtv,
                    ],
                  ].map(([label, ok]) => (
                    <div
                      key={String(label)}
                      className="flex items-center justify-between px-4 py-3.5 text-xs"
                    >
                      <span className="text-ink">{String(label)}</span>
                      <StatusChip status={ok ? 'verified' : 'LTV_POLICY_BREACH'} />
                    </div>
                  ))}
                </div>

                {user?.role !== 'lender' || user.id === pledge.makerUserId ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#f59e0b]/35 bg-[#f59e0b]/[0.08] p-4 text-xs text-[#d97706] dark:text-[#f59e0b]">
                    <span>
                      {user?.id === pledge.makerUserId
                        ? `4-eyes policy: You (${user.name}) created this request. A second lender checker must approve.`
                        : 'Switch to a second lender user (checker@demo.com) to verify.'}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void quickSwitch('checker@demo.com')}
                    >
                      <UserCheck className="h-4 w-4" />
                      Switch to 2nd Lender (Checker)
                    </Button>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <Button
                      disabled={transitionMutation.isPending}
                      onClick={() =>
                        transitionMutation.mutate({ targetStatus: 'verified' })
                      }
                    >
                      {transitionMutation.isPending ? 'Approving…' : 'Approve & verify (4-Eyes)'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {stepIndex === 3 && pledge && (
            <Card>
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">
                  Step 4 · Disburse &amp; Activate Lien
                </h2>
                <p className="mt-1 text-xs text-dim">
                  Confirm final loan disbursement and lock the collateral lien as ACTIVE.
                </p>
              </div>
              <CardContent className="space-y-5 p-6">
                <div className="grid grid-cols-1 gap-4 border border-line bg-code p-4 sm:grid-cols-3">
                  <div>
                    <div className="font-mono text-[9px] text-subtle uppercase">
                      Disbursement Amount
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold text-ink">
                      {formatINR(pledge.amountINR)}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] text-subtle uppercase">
                      4-Eyes Approval ID
                    </div>
                    <div className="mt-1 font-mono text-xs text-accent">
                      {pledge.fourEyesId ?? 'Generated on verify'}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] text-subtle uppercase">Checker</div>
                    <div className="mt-1 text-xs text-ink">{pledge.checkerName}</div>
                  </div>
                </div>

                {user?.role !== 'lender' ? (
                  <div className="flex justify-between border border-[#f59e0b]/35 bg-[#f59e0b]/[0.08] p-4 text-xs text-[#d97706] dark:text-[#f59e0b]">
                    <span>Switch to a lender role to disburse.</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void quickSwitch('lender@demo.com')}
                    >
                      Switch to Lender
                    </Button>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <Button
                      disabled={transitionMutation.isPending}
                      onClick={() =>
                        transitionMutation.mutate({ targetStatus: 'active' })
                      }
                    >
                      {transitionMutation.isPending
                        ? 'Disbursing…'
                        : 'Confirm Disbursement & Activate'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {stepIndex === 4 && pledge && (
            <div className="space-y-4">
              <Card className="border-accent/30">
                <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-accent" />
                    <div>
                      <h2 className="text-sm font-semibold text-ink">Pledge Summary</h2>
                      <p className="font-mono text-[10px] text-dim">
                        4-EYES ID: {pledge.fourEyesId ?? '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusChip status={pledge.status} />
                    {pledge.status === 'active' && user?.role === 'lender' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setReleaseOpen(true)}
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Release Lien
                      </Button>
                    )}
                  </div>
                </div>
                <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                  <div>
                    <div className="font-mono text-[9px] text-subtle uppercase">Lender</div>
                    <div className="mt-1 text-xs font-semibold text-ink">
                      {pledge.lenderOrgName}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] text-subtle uppercase">
                      Loan Amount
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-ink">
                      {formatINR(pledge.amountINR)}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9px] text-subtle uppercase">
                      Receipt Fingerprint
                    </div>
                    <div className="mt-1">
                      <HashDisplay hash={pledge.receiptFingerprint} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <div className="border-b border-line px-5 py-4">
                  <h3 className="text-sm font-semibold text-ink">
                    Read-Only Custody Timeline
                  </h3>
                </div>
                <CardContent className="p-6">
                  <div className="relative pl-0 before:absolute before:top-4 before:bottom-4 before:left-[14px] before:border-l before:border-dashed before:border-line-strong">
                    {events.map((ev) => (
                      <TimelineEvent key={ev._id} event={ev} />
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      <Modal
        open={releaseOpen}
        onClose={() => setReleaseOpen(false)}
        title="Release active lien?"
        description="This marks the pledge RELEASED and opens the partial unique index slot so the receipt can be re-pledged cleanly."
      >
        <div className="mt-4 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setReleaseOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={releaseMutation.isPending}
            onClick={() => releaseMutation.mutate()}
          >
            {releaseMutation.isPending ? 'Releasing…' : 'Confirm Release'}
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
