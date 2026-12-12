import { useEffect, useState } from 'react';
import { FileText, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime, formatINR } from '../../lib/design';
import type { ApiErrorShape } from '../../types/api';
import { HashDisplay } from './HashDisplay';

interface IncidentBriefState {
  brief: string;
  source: 'featherless-ai' | 'deterministic-fallback';
}

export function ErrorBanner({
  error,
  incidentContext,
  onDismiss,
}: {
  error: ApiErrorShape | null;
  incidentContext?: {
    receiptNumber?: string;
    actorName?: string;
  };
  onDismiss?: () => void;
}) {
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefResult, setBriefResult] = useState<IncidentBriefState | null>(null);

  useEffect(() => {
    setBriefResult(null);
    setBriefLoading(false);
  }, [error]);

  if (!error) return null;

  const isDoublePledge = error.code === 'DOUBLE_PLEDGE_DETECTED';
  const isHashMismatch =
    error.code === 'RECEIPT_HASH_MISMATCH' || error.code === 'INTEGRITY_HASH_MISMATCH';
  const isInterlockError = isDoublePledge || isHashMismatch;
  const d = error.detail ?? {};

  const handleGenerateBrief = async () => {
    if (briefLoading) return;
    setBriefLoading(true);
    try {
      const result = await api.generateIncidentBrief({
        code: error.code,
        receiptNumber: incidentContext?.receiptNumber ?? d.receiptNumber ?? 'UNKNOWN',
        actorName: incidentContext?.actorName ?? 'Requesting Lender',
        existingPledge: isDoublePledge
          ? {
              lenderName: d.lenderOrgName ? String(d.lenderOrgName) : undefined,
              loanAmountINR: d.amount ? Number(d.amount) : undefined,
              pledgedAt: d.pledged_at ? String(d.pledged_at) : undefined,
            }
          : null,
        fieldDiff: isHashMismatch
          ? {
              expected_fingerprint: d.expected_fingerprint,
              actual_fingerprint: d.actual_fingerprint,
            }
          : undefined,
        detail: d,
        timestamp: new Date().toISOString(),
      });
      setBriefResult(result);
    } catch {
      // Endpoint always attempts deterministic fallback; handle unexpected network errors quietly
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div
      role="alert"
      className="border border-[#f43f5e]/40 bg-[#f43f5e]/[0.08] p-4"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#f43f5e]" />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              {isDoublePledge
                ? `Blocked: Already pledged to ${String(d.lenderOrgName ?? 'another lender')}${
                    d.amount ? ` for ${formatINR(Number(d.amount))}` : ''
                  }${d.pledged_at ? ` on ${formatDateTime(String(d.pledged_at))}` : ''}.`
                : isHashMismatch
                  ? 'Blocked: Receipt details do not match the issued cryptographic fingerprint.'
                  : error.message}
            </p>
            <div className="flex items-center gap-2">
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
          </div>

          {(isDoublePledge || isHashMismatch) && (
            <p className="text-xs text-dim">{error.message}</p>
          )}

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
                  Expected Fingerprint
                </div>
                <HashDisplay hash={String(d.expected_fingerprint ?? '')} />
              </div>
              <div>
                <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                  Submitted Fingerprint
                </div>
                <HashDisplay hash={String(d.actual_fingerprint ?? '')} />
              </div>
            </div>
          )}

          {isInterlockError && (
            <div className="pt-2">
              <button
                type="button"
                disabled={briefLoading}
                onClick={() => void handleGenerateBrief()}
                className="inline-flex items-center gap-2 border border-[#f43f5e]/45 bg-code px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.04em] text-ink transition-colors hover:border-[#f43f5e] disabled:opacity-60"
              >
                {briefLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#f43f5e]" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-[#f43f5e]" />
                )}
                <span>
                  {briefLoading
                    ? 'Generating WDRA Incident Brief...'
                    : 'Generate WDRA Incident Brief'}
                </span>
              </button>

              {briefResult && (
                <div className="mt-3 border border-line-strong bg-code p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                    <span className="font-mono text-[9px] tracking-[0.08em] text-subtle uppercase">
                      WDRA REGULATORY INCIDENT BRIEF
                    </span>
                    {briefResult.source === 'featherless-ai' ? (
                      <span className="inline-flex items-center gap-1 border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[9px] font-semibold text-accent">
                        <Sparkles className="h-2.5 w-2.5" />
                        POWERED BY FEATHERLESS AI
                      </span>
                    ) : (
                      <span className="border border-line bg-panel px-2 py-0.5 font-mono text-[9px] text-dim">
                        DETERMINISTIC FALLBACK
                      </span>
                    )}
                  </div>
                  <div className="whitespace-pre-line font-mono text-xs leading-relaxed text-ink">
                    {briefResult.brief}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
