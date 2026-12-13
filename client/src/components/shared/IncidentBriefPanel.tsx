import { Fragment, type ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { formatDateTime } from '../../lib/design';
import type { IncidentBriefResponse } from '../../types/api';
import { HashDisplay } from './HashDisplay';

interface BriefMetaFallback {
  incidentCode?: string;
  actor?: string;
  receiptId?: string;
  expectedHash?: string;
  submittedHash?: string;
  timestamp?: string;
}

/**
 * Renders inline Markdown emphasis (**bold**) and inline code/hash pills (`...`)
 * without ever exposing raw asterisks or backticks.
 */
function renderFormattedInline(text: string): ReactNode[] {
  const cleaned = text
    .replace(/^\s*(?:[-•*]|\d+\.)\s+/, '')
    .trim();
  const tokens = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="mx-0.5 inline-block border border-line bg-panel px-1.5 py-0.5 font-mono text-[10px] text-accent"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function parseRawLines(rawBrief: string): Array<{ label?: string; body: string }> {
  return rawBrief
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-•*]|\d+\.)\s*/, '').trim())
    .filter(Boolean)
    .map((line) => {
      const stripped = line.replace(/\*\*/g, '');
      const colonIdx = stripped.indexOf(':');
      if (colonIdx > 1 && colonIdx < 34) {
        const label = stripped.slice(0, colonIdx).trim();
        const body = line
          .replace(new RegExp(`^\\*?\\*?${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*?\\*?:\\s*`), '')
          .trim();
        return { label, body };
      }
      return { body: line };
    });
}

export function IncidentBriefPanel({
  result,
  fallback,
  heading = 'WDRA REGULATORY INCIDENT BRIEF',
}: {
  result: IncidentBriefResponse;
  fallback?: BriefMetaFallback;
  heading?: string;
}) {
  const s = result.structured;
  const incidentCode = s?.incidentCode ?? fallback?.incidentCode ?? 'INTERLOCK_BLOCKED';
  const actor = s?.actor ?? fallback?.actor ?? 'Requesting Lender';
  const receiptId = s?.receiptId ?? fallback?.receiptId ?? '—';
  const timestamp =
    s?.timestampIST ?? (fallback?.timestamp ? formatDateTime(fallback.timestamp) : '—');
  const expectedHash = s?.expectedHash ?? fallback?.expectedHash;
  const submittedHash = s?.submittedHash ?? fallback?.submittedHash;

  return (
    <div className="mt-3 border border-line-strong bg-code p-4 text-left">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <span className="font-mono text-[9px] font-semibold tracking-[0.08em] text-subtle uppercase">
          {heading}
        </span>
        {result.source === 'featherless-ai' ? (
          <span className="inline-flex items-center gap-1 border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.06em] text-accent">
            <Sparkles className="h-2.5 w-2.5" />
            POWERED BY FEATHERLESS AI
          </span>
        ) : (
          <span className="border border-line bg-panel px-2 py-0.5 font-mono text-[9px] tracking-[0.06em] text-dim">
            DETERMINISTIC FALLBACK
          </span>
        )}
      </div>

      {/* Key-value metadata summary grid */}
      <div className="grid grid-cols-1 gap-3 border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
            Incident Code
          </div>
          <div className="mt-1">
            <span className="inline-block border border-[#f43f5e]/35 bg-[#f43f5e]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#e11d48] dark:text-[#f43f5e]">
              {incidentCode}
            </span>
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">Actor</div>
          <div className="mt-1 text-xs font-medium text-ink">{actor}</div>
        </div>
        <div>
          <div className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
            Receipt ID
          </div>
          <div className="mt-1 font-mono text-xs font-semibold text-ink">{receiptId}</div>
        </div>
        <div>
          <div className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
            Timestamp
          </div>
          <div className="mt-1 font-mono text-[11px] text-ink">{timestamp}</div>
        </div>
      </div>

      {s ? (
        <div className="mt-3 space-y-3 text-xs leading-relaxed text-dim">
          <div className="border border-line bg-surface p-3">
            <div className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
              Summary · {s.incidentType}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink">
              {renderFormattedInline(s.summary)}
            </p>
          </div>

          {s.priorEncumbrance && (
            <div className="border border-line bg-surface px-3 py-2.5">
              <div className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
                Prior Encumbrance
              </div>
              <div className="mt-1 text-xs font-medium text-ink">
                {renderFormattedInline(s.priorEncumbrance)}
              </div>
            </div>
          )}

          {(expectedHash || submittedHash) && (
            <div className="grid grid-cols-1 gap-3 border border-[#f43f5e]/25 bg-surface p-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
                  Expected Fingerprint
                </div>
                <HashDisplay hash={expectedHash ?? '—'} />
              </div>
              <div>
                <div className="mb-1 font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
                  Submitted Fingerprint
                </div>
                <HashDisplay hash={submittedHash ?? '—'} />
              </div>
            </div>
          )}

          <div className="border border-accent/25 bg-accent/[0.04] p-3">
            <div className="font-mono text-[9px] tracking-[0.06em] text-accent uppercase">
              Recommended WDRA Action
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink">
              {renderFormattedInline(s.recommendedAction)}
            </p>
          </div>
        </div>
      ) : (
        <dl className="mt-3 space-y-2 border border-line bg-surface p-3 text-xs leading-relaxed">
          {parseRawLines(result.brief).map((item, idx) => (
            <div key={idx} className="border-b border-line pb-2 last:border-b-0 last:pb-0">
              {item.label && (
                <dt className="font-mono text-[9px] tracking-[0.06em] text-subtle uppercase">
                  {item.label}
                </dt>
              )}
              <dd className="mt-0.5 text-ink">{renderFormattedInline(item.body)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
