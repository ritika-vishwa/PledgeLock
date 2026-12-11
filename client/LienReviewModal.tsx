import { ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { LTV_REVIEW_THRESHOLD } from './constants';
import type { Receipt } from './types';
import { formatINR } from './utils/format';
import DataRow from './DataRow';

interface Props {
  receipt: Receipt;
  lenderName: string;
  commodity: string;
  quantityMT: number;
  loanAmountINR: number;
  hashMatches: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function LienReviewModal({
  receipt,
  lenderName,
  commodity,
  quantityMT,
  loanAmountINR,
  hashMatches,
  onConfirm,
  onCancel,
}: Props) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const ltv = (loanAmountINR / receipt.valuationINR) * 100;
  const ltvHigh = ltv > LTV_REVIEW_THRESHOLD;

  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm" onMouseDown={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lien-review-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="animate-result-in w-full max-w-md rounded-md border border-zinc-700 bg-zinc-900 shadow-2xl shadow-black/70"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 id="lien-review-title" className="text-sm font-semibold text-zinc-100">
              Lien verification
            </h2>
            <span className="rounded-sm border border-amber-500/50 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-300">
              PENDING REVIEW
            </span>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="text-zinc-500 hover:text-zinc-200">
            <X size={16} aria-hidden />
          </button>
        </div>

        <dl className="px-4 py-2">
          <DataRow label="Lender">{lenderName}</DataRow>
          <DataRow label="Receipt" mono>{receipt.receiptNumber} · {receipt.warehouseId}</DataRow>
          <DataRow label="Collateral" mono>{quantityMT} MT {commodity}</DataRow>
          <DataRow label="Valuation" mono>{formatINR(receipt.valuationINR)}</DataRow>
          <DataRow label="Loan amount" mono>{formatINR(loanAmountINR)}</DataRow>
          <DataRow label="LTV">
            <span className={`font-mono text-xs ${ltvHigh ? 'text-amber-300' : 'text-emerald-300'}`}>
              {ltv.toFixed(1)}%{ltvHigh && ` · above ${LTV_REVIEW_THRESHOLD}% review line`}
            </span>
          </DataRow>
          <DataRow label="Hash check">
            {hashMatches ? (
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-300">
                <ShieldCheck size={13} aria-hidden /> HASH MATCH
              </span>
            ) : (
              <span className="inline-flex animate-pulse items-center gap-1 font-mono text-xs font-semibold text-rose-300">
                <ShieldAlert size={13} aria-hidden /> HASH MISMATCH
              </span>
            )}
          </DataRow>
        </dl>

        {!hashMatches && (
          <p className="mx-4 mb-2 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            These fields no longer reproduce the genesis hash. The server will reject this pledge and log TAMPER_DETECTED.
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-zinc-800 px-4 py-3">
          <button type="button" onClick={onCancel} className="btn border-zinc-700 text-zinc-300 hover:bg-zinc-800">
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className={`btn font-semibold ${hashMatches ? 'border-emerald-400 bg-emerald-500 text-zinc-950 hover:bg-emerald-400' : 'border-rose-500/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'}`}
          >
            {hashMatches ? 'Confirm and execute' : 'Execute anyway'}
          </button>
        </div>
      </div>
    </div>
  );
}
