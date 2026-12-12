import { ShieldAlert } from 'lucide-react';
import { formatDateTime, formatINR } from '../../lib/design';
import type { ApiErrorShape } from '../../types/api';
import { HashDisplay } from './HashDisplay';

export function ErrorBanner({
  error,
  onDismiss,
}: {
  error: ApiErrorShape | null;
  onDismiss?: () => void;
}) {
  if (!error) return null;

  const isDoublePledge = error.code === 'DOUBLE_PLEDGE_DETECTED';
  const isHashMismatch = error.code === 'RECEIPT_HASH_MISMATCH';
  const d = error.detail ?? {};

  return (
    <div
      role="alert"
      className="border border-[#f43f5e]/40 bg-[#f43f5e]/[0.08] p-4"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#f43f5e]" />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="border border-[#f43f5e]/30 bg-code px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#e11d48] dark:text-[#f43f5e]">
              {error.code}
            </span>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="font-mono text-[10px] text-dim hover:text-ink"
              >
                DISMISS
              </button>
            )}
          </div>

          <p className="text-xs font-semibold text-ink">{error.message}</p>

          {isDoublePledge && error.detail && (
            <div className="mt-3 grid grid-cols-1 gap-3 border border-[#f43f5e]/25 bg-code p-3 sm:grid-cols-3">
              <div>
                <div className="font-mono text-[9px] text-subtle uppercase">Prior Lender</div>
                <div className="mt-1 text-xs font-medium text-ink">
                  {String(d.lenderOrgName ?? '—')}
                </div>
              </div>
              <div>
                <div className="font-mono text-[9px] text-subtle uppercase">Pledged At</div>
                <div className="mt-1 font-mono text-[11px] text-ink">
                  {formatDateTime(String(d.pledged_at ?? ''))}
                </div>
              </div>
              <div>
                <div className="font-mono text-[9px] text-subtle uppercase">
                  Existing Loan Amount
                </div>
                <div className="mt-1 font-mono text-xs font-medium text-ink">
                  {d.amount ? formatINR(Number(d.amount)) : '—'}
                </div>
              </div>
            </div>
          )}

          {isHashMismatch && error.detail && (
            <div className="mt-3 grid grid-cols-1 gap-3 border border-[#f43f5e]/25 bg-code p-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                  expected_fingerprint
                </div>
                <HashDisplay hash={String(d.expected_fingerprint ?? '')} />
              </div>
              <div>
                <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                  actual_fingerprint
                </div>
                <HashDisplay hash={String(d.actual_fingerprint ?? '')} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
