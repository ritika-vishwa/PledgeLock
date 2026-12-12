import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardCheck, FilePlus2 } from 'lucide-react';
import { AppLayout } from '../components/shared/AppLayout';
import { EmptyState } from '../components/shared/EmptyState';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { HashDisplay } from '../components/shared/HashDisplay';
import { PageHeader } from '../components/shared/PageHeader';
import { StatusChip } from '../components/shared/StatusChip';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Skeleton } from '../components/ui/skeleton';
import { api, toApiError } from '../lib/api';
import { formatDateTime, formatINR } from '../lib/design';
import type { ApiErrorShape, Pledge } from '../types/api';

export default function WarehouseConsolePage() {
  const queryClient = useQueryClient();

  const [receiptNumber, setReceiptNumber] = useState(
    `WR-${Math.floor(1100 + Math.random() * 8800)}`,
  );
  const [commodity, setCommodity] = useState('Basmati Rice');
  const [quantityMT, setQuantityMT] = useState('400');
  const [warehouseLocation, setWarehouseLocation] = useState('Karnal Agri Hub · WH-KNL-04');
  const [declaredValueINR, setDeclaredValueINR] = useState('26000000');

  const [issuedResult, setIssuedResult] = useState<{
    receiptNumber: string;
    fingerprint: string;
    signature: string;
  } | null>(null);
  const [formError, setFormError] = useState<ApiErrorShape | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<Pledge | null>(null);
  const [checklist, setChecklist] = useState({
    goodsPresent: false,
    sealIntact: false,
    quantityMatches: false,
  });
  const [custodyError, setCustodyError] = useState<ApiErrorShape | null>(null);

  const pendingQuery = useQuery({
    queryKey: ['pledges', 'warehouse-pending'],
    queryFn: () => api.listPledges({ status: 'requested', limit: 50 }),
  });

  const issueMutation = useMutation({
    mutationFn: () =>
      api.createReceipt({
        receiptNumber: receiptNumber.trim(),
        commodity: commodity.trim(),
        quantityMT: Number(quantityMT),
        warehouseLocation: warehouseLocation.trim(),
        declaredValueINR: Number(declaredValueINR),
      }),
    onSuccess: async (res) => {
      setFormError(null);
      setIssuedResult({
        receiptNumber: res.receipt.receiptNumber,
        fingerprint: res.fingerprint,
        signature: res.signature,
      });
      setReceiptNumber(`WR-${Math.floor(1100 + Math.random() * 8800)}`);
      await queryClient.invalidateQueries();
    },
    onError: (err) => setFormError(toApiError(err)),
  });

  const confirmMutation = useMutation({
    mutationFn: (pledgeId: string) =>
      api.transitionPledge(pledgeId, {
        targetStatus: 'custody_confirmed',
        checklist,
      }),
    onSuccess: async () => {
      setConfirmTarget(null);
      setChecklist({ goodsPresent: false, sealIntact: false, quantityMatches: false });
      setCustodyError(null);
      await queryClient.invalidateQueries();
    },
    onError: (err) => setCustodyError(toApiError(err)),
  });

  const handleIssue = (e: FormEvent) => {
    e.preventDefault();
    if (!receiptNumber.trim() || !commodity.trim() || !warehouseLocation.trim()) {
      setFormError({ code: 'VALIDATION_ERROR', message: 'All receipt fields are required.' });
      return;
    }
    if (Number(quantityMT) <= 0 || Number(declaredValueINR) <= 0) {
      setFormError({
        code: 'VALIDATION_ERROR',
        message: 'Quantity and declared value must be positive numbers.',
      });
      return;
    }
    issueMutation.mutate();
  };

  const pendingPledges = pendingQuery.data?.pledges ?? [];

  return (
    <AppLayout>
      <PageHeader
        eyebrow="WORKSPACE / WAREHOUSE CONSOLE"
        title="Warehouse Console"
        description="Issue ed25519-signed e-NWRs and confirm physical custody for incoming lender pledge requests."
      />

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center border border-accent/25 bg-accent/[0.08] text-accent">
                <FilePlus2 className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Issue receipt</h2>
                <p className="text-xs text-dim">SHA-256 fingerprint + ed25519 signature</p>
              </div>
            </div>
            <span className="font-mono text-[9px] text-subtle">01 / MINT</span>
          </div>

          <CardContent className="space-y-4 p-5">
            {formError && (
              <ErrorBanner error={formError} onDismiss={() => setFormError(null)} />
            )}

            <form onSubmit={handleIssue} className="space-y-4">
              <div>
                <label
                  htmlFor="wh-rec-no"
                  className="mb-1.5 block font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                >
                  Receipt Number
                </label>
                <Input
                  id="wh-rec-no"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="wh-commodity"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                  >
                    Commodity
                  </label>
                  <Input
                    id="wh-commodity"
                    value={commodity}
                    onChange={(e) => setCommodity(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="wh-qty"
                    className="mb-1.5 block font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                  >
                    Quantity (MT)
                  </label>
                  <Input
                    id="wh-qty"
                    type="number"
                    min={1}
                    value={quantityMT}
                    onChange={(e) => setQuantityMT(e.target.value)}
                    className="font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="wh-loc"
                  className="mb-1.5 block font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                >
                  Warehouse Location
                </label>
                <Input
                  id="wh-loc"
                  value={warehouseLocation}
                  onChange={(e) => setWarehouseLocation(e.target.value)}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="wh-val"
                  className="mb-1.5 block font-mono text-[9px] tracking-[0.07em] text-dim uppercase"
                >
                  Declared Value (INR)
                </label>
                <Input
                  id="wh-val"
                  type="number"
                  min={1}
                  value={declaredValueINR}
                  onChange={(e) => setDeclaredValueINR(e.target.value)}
                  className="font-mono"
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={issueMutation.isPending}>
                {issueMutation.isPending ? 'Minting & Signing…' : 'Issue Signed Receipt'}
              </Button>
            </form>

            {issuedResult && (
              <div className="space-y-3 border border-accent/30 bg-accent/[0.06] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-accent">
                    <CheckCircle2 className="h-4 w-4" />
                    Minted {issuedResult.receiptNumber}
                  </span>
                  <Link
                    to={`/receipts/${issuedResult.receiptNumber}`}
                    className="font-mono text-[10px] text-accent hover:underline"
                  >
                    View receipt →
                  </Link>
                </div>
                <div>
                  <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                    SHA-256 Fingerprint
                  </div>
                  <HashDisplay hash={issuedResult.fingerprint} />
                </div>
                <div>
                  <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                    ed25519 Signature
                  </div>
                  <HashDisplay hash={issuedResult.signature} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center border border-[#f59e0b]/25 bg-[#f59e0b]/[0.10] text-[#d97706] dark:text-[#f59e0b]">
                <ClipboardCheck className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Pending custody confirmations
                </h2>
                <p className="text-xs text-dim">
                  Pledges in REQUESTED state awaiting physical inspection
                </p>
              </div>
            </div>
            <span className="font-mono text-[9px] text-subtle">02 / QUEUE</span>
          </div>

          <CardContent className="p-0">
            {pendingQuery.isLoading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : pendingPledges.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={CheckCircle2}
                  title="No custody confirmations pending"
                  description="All requested pledges have been inspected by the warehouse."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left">
                  <thead>
                    <tr className="bg-panel font-mono text-[9px] tracking-[0.05em] text-subtle uppercase">
                      <th className="px-5 py-3.5">Receipt</th>
                      <th className="px-5 py-3.5">Lender</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Requested</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs">
                    {pendingPledges.map((p) => (
                      <tr key={p._id} className="hover:bg-ink/[0.02]">
                        <td className="px-5 py-4 font-mono text-[11px] font-semibold text-ink">
                          {p.receiptNumber}
                        </td>
                        <td className="px-5 py-4 text-xs text-ink">
                          <div>{p.lenderOrgName}</div>
                          <div className="text-[10px] text-subtle">{p.makerName}</div>
                        </td>
                        <td className="px-5 py-4 font-mono text-[11px]">
                          {formatINR(p.amountINR)}
                        </td>
                        <td className="px-5 py-4 font-mono text-[10px] text-dim">
                          {formatDateTime(p.pledgedAt)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <StatusChip status={p.status} />
                            <Button
                              size="sm"
                              onClick={() => {
                                setConfirmTarget(p);
                                setCustodyError(null);
                              }}
                            >
                              Confirm custody
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={`Confirm custody · ${confirmTarget?.receiptNumber ?? ''}`}
        description="Verify physical collateral condition before transitioning this pledge to CUSTODY_CONFIRMED."
      >
        <div className="space-y-4">
          {custodyError && (
            <ErrorBanner error={custodyError} onDismiss={() => setCustodyError(null)} />
          )}

          <div className="space-y-2.5">
            {(
              [
                ['goodsPresent', 'Goods physically present'],
                ['sealIntact', 'Seal intact'],
                ['quantityMatches', 'Quantity matches receipt'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-3 border border-line bg-code p-3 text-xs text-ink"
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

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setConfirmTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={
                confirmMutation.isPending ||
                !checklist.goodsPresent ||
                !checklist.sealIntact ||
                !checklist.quantityMatches
              }
              onClick={() => confirmTarget && confirmMutation.mutate(confirmTarget._id)}
            >
              {confirmMutation.isPending ? 'Confirming…' : 'Confirm custody'}
            </Button>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
