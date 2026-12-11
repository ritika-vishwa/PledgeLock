import { Loader2, Lock } from 'lucide-react';
import { useCallback, useState } from 'react';
import LienReviewModal from './LienReviewModal';
import LiveHashBox from './LiveHashBox';
import ResultPanel from './ResultPanel';
import StatusPill from './StatusPill';
import { submitPledge } from './api';
import { DEFAULT_LTV, DEMO_RECEIPT, getRole } from './constants';
import { useLiveHash } from './useLiveHash';
import type { PledgeOutcome, PledgeRequest, Receipt, RoleId } from './types';
import { formatINR } from './utils/format';

interface Props {
  receipts: Receipt[];
  activeNumber: string | null;
  role: RoleId;
  onSelectReceipt: (receiptNumber: string) => void;
  onRoleChange: (role: RoleId) => void;
  onRefresh: () => Promise<void>;
  onInspect: (receiptNumber: string) => void;
}

/** Local overrides of the registry values; an absent key means "use the registry value". */
interface Edits {
  quantity?: string;
  commodity?: string;
  loan?: string;
}

const defaultLoan = (r: Receipt) => Math.round((r.valuationINR * DEFAULT_LTV) / 1000) * 1000;

const PRESETS = [
  { id: 1, label: '1. Clean Pledge (SBI)', style: 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10' },
  { id: 2, label: '2. Double-Pledge Attack (HDFC)', style: 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10' },
  { id: 3, label: '3. Quantity Tamper (+300 MT)', style: 'border-rose-500/40 text-rose-300 hover:bg-rose-500/10' },
] as const;

export default function PledgeTerminal({
  receipts,
  activeNumber,
  role,
  onSelectReceipt,
  onRoleChange,
  onRefresh,
  onInspect,
}: Props) {
  const [edits, setEdits] = useState<Edits>({});
  const [outcome, setOutcome] = useState<PledgeOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const receipt = receipts.find((r) => r.receiptNumber === activeNumber) ?? null;
  const roleConfig = getRole(role);

  const quantity = edits.quantity ?? (receipt ? String(receipt.quantityMT) : '');
  const commodity = edits.commodity ?? receipt?.commodity ?? '';
  const loan = edits.loan ?? (receipt ? String(defaultLoan(receipt)) : '');

  const liveHash = useLiveHash(
    receipt
      ? { receiptNumber: receipt.receiptNumber, warehouseId: receipt.warehouseId, commodity, quantityMT: quantity }
      : null,
  );
  const hashMatches = receipt !== null && liveHash === receipt.genesisHash;

  const quantityValid = quantity.trim() !== '' && Number.isFinite(Number(quantity));
  const loanValid = Number(loan) > 0;
  const isAuditor = role === 'AUDITOR';
  const canSubmit = receipt !== null && !isAuditor && quantityValid && loanValid && commodity.trim() !== '' && !pending;

  const runPledge = async (payload: PledgeRequest) => {
    setReviewOpen(false);
    setPending(true);
    setOutcome(null);
    const result = await submitPledge(payload);
    setOutcome(result);
    await onRefresh();
    setPending(false);
  };

  const confirmReview = () => {
    if (!receipt || !canSubmit) return;
    void runPledge({
      receiptNumber: receipt.receiptNumber,
      warehouseId: receipt.warehouseId,
      commodity,
      quantityMT: Number(quantity),
      lenderId: roleConfig.lenderId ?? roleConfig.id,
      lenderName: roleConfig.lenderName,
      loanAmountINR: Number(loan),
    });
  };

  const runPreset = (preset: 1 | 2 | 3) => {
    const target = receipts.find((r) => r.receiptNumber === DEMO_RECEIPT) ?? receipts[0];
    if (!target || pending) return;
    const presetRole = getRole(preset === 2 ? 'LENDER_B' : 'LENDER_A');
    const quantityMT = preset === 3 ? target.quantityMT + 300 : target.quantityMT;

    onSelectReceipt(target.receiptNumber);
    onRoleChange(presetRole.id);
    setEdits(preset === 3 ? { quantity: String(quantityMT) } : {});
    void runPledge({
      receiptNumber: target.receiptNumber,
      warehouseId: target.warehouseId,
      commodity: target.commodity,
      quantityMT,
      lenderId: presetRole.lenderId ?? presetRole.id,
      lenderName: presetRole.lenderName,
      loanAmountINR: defaultLoan(target),
    });
  };

  const closeReview = useCallback(() => setReviewOpen(false), []);

  if (!receipt) return null;

  const quantityEdited = quantity !== String(receipt.quantityMT);
  const commodityEdited = commodity !== receipt.commodity;
  const ltv = loanValid ? (Number(loan) / receipt.valuationINR) * 100 : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <section className="panel pad stack" aria-label="Collateral input">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">Collateral input</h2>
            <StatusPill status={receipt.status} />
          </div>

          <div>
            <label htmlFor="receipt-select" className="label mb-1 block">e-NWR</label>
            <select
              id="receipt-select"
              className="field"
              value={receipt.receiptNumber}
              onChange={(e) => {
                onSelectReceipt(e.target.value);
                setEdits({});
              }}
            >
              {receipts.map((r) => (
                <option key={r.receiptNumber} value={r.receiptNumber}>
                  {r.receiptNumber} · {r.commodity} · {r.status}
                </option>
              ))}
            </select>
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 font-mono text-xs">
            <div>
              <dt className="label">Depositor</dt>
              <dd className="font-sans text-zinc-200">{receipt.depositorName}</dd>
            </div>
            <div>
              <dt className="label">Warehouse</dt>
              <dd className="text-zinc-200">{receipt.warehouseId}</dd>
            </div>
            <div>
              <dt className="label">Valuation</dt>
              <dd className="text-zinc-200">{formatINR(receipt.valuationINR)}</dd>
            </div>
            <div>
              <dt className="label">Registered qty</dt>
              <dd className="text-zinc-200">{receipt.quantityMT} MT</dd>
            </div>
          </dl>

          <div className="grid grid-cols-[7rem_1fr] gap-3">
            <div>
              <label htmlFor="quantity" className="label mb-1 flex items-center justify-between">
                Quantity (MT)
              </label>
              <input
                id="quantity"
                className={`field ${quantityEdited ? 'border-amber-500/60' : ''}`}
                inputMode="decimal"
                value={quantity}
                onChange={(e) => setEdits((p) => ({ ...p, quantity: e.target.value.replace(/[^\d.]/g, '') }))}
                aria-invalid={!quantityValid}
              />
            </div>
            <div>
              <label htmlFor="commodity" className="label mb-1 block">Commodity</label>
              <input
                id="commodity"
                className={`field ${commodityEdited ? 'border-amber-500/60' : ''}`}
                value={commodity}
                onChange={(e) => setEdits((p) => ({ ...p, commodity: e.target.value }))}
              />
            </div>
          </div>
          {(quantityEdited || commodityEdited) && (
            <p className="-mt-2 text-xs text-amber-300">
              Edited from registry values.{' '}
              <button type="button" className="underline hover:text-amber-200" onClick={() => setEdits((p) => ({ loan: p.loan }))}>
                Restore
              </button>
            </p>
          )}

          <div>
            <label htmlFor="loan" className="label mb-1 block">Loan amount (INR)</label>
            <input
              id="loan"
              className="field"
              inputMode="numeric"
              value={loan}
              onChange={(e) => setEdits((p) => ({ ...p, loan: e.target.value.replace(/\D/g, '') }))}
              aria-invalid={!loanValid}
            />
            <p className="mt-1 font-mono text-xs text-zinc-500">
              {loanValid ? `${formatINR(Number(loan))} · LTV ${ltv.toFixed(1)}%` : 'Enter a loan amount'}
            </p>
          </div>

          <LiveHashBox genesisHash={receipt.genesisHash} liveHash={liveHash} />

          <div>
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              disabled={!canSubmit}
              className="btn w-full border-accent bg-accent py-2 text-sm font-semibold text-zinc-950 hover:brightness-110"
            >
              {pending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Lock size={14} aria-hidden />}
              Execute Collateral Pledge
            </button>
            <p className="mt-1.5 text-xs text-zinc-500">
              {isAuditor
                ? 'Auditor view is read-only. Switch to a lender to execute a pledge.'
                : `Acting as ${roleConfig.lenderName}. A lien review opens before anything is written.`}
            </p>
          </div>
        </section>

        <ResultPanel outcome={outcome} pending={pending} receiptNumber={receipt.receiptNumber} onInspect={onInspect} />
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 border-t border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2">
          <span className="label mr-1">Fraud simulation</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => runPreset(p.id)}
              disabled={pending}
              className={`btn rounded-full font-mono ${p.style}`}
            >
              {p.label}
            </button>
          ))}
          <span className="hidden text-xs text-zinc-600 md:inline">Run in order on {DEMO_RECEIPT}.</span>
        </div>
      </div>

      {reviewOpen && canSubmit && (
        <LienReviewModal
          receipt={receipt}
          lenderName={roleConfig.lenderName}
          commodity={commodity}
          quantityMT={Number(quantity)}
          loanAmountINR={Number(loan)}
          hashMatches={hashMatches}
          onConfirm={confirmReview}
          onCancel={closeReview}
        />
      )}
    </div>
  );
}
