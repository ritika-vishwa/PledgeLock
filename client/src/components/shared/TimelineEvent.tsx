import { useState } from 'react';
import { ChevronDown, ChevronUp, Code2 } from 'lucide-react';
import { formatDateTime } from '../../lib/design';
import type { CustodyEventRecord } from '../../types/api';
import { HashDisplay } from './HashDisplay';
import { StatusChip } from './StatusChip';

export function TimelineEvent({
  event,
  broken = false,
}: {
  event: CustodyEventRecord;
  broken?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const isFraud =
    event.eventType === 'DOUBLE_PLEDGE_BLOCKED' || event.eventType === 'TAMPER_DETECTED';

  return (
    <div id={`event-${event.sequence}`} className="relative flex gap-4 pb-5 last:pb-0">
      <div
        className={`relative z-10 flex h-[29px] w-[29px] shrink-0 items-center justify-center border font-mono text-[10px] ${
          broken || isFraud
            ? 'border-[#f43f5e] bg-panel text-[#f43f5e]'
            : 'border-accent/60 bg-panel text-accent'
        }`}
      >
        {String(event.sequence).padStart(2, '0')}
      </div>

      <div
        className={`flex-1 border p-4 ${
          broken
            ? 'border-[#f43f5e]/50 bg-[#f43f5e]/5'
            : 'border-line bg-panel'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[9px] tracking-[0.09em] text-subtle">
              BLOCK #{String(event.sequence).padStart(2, '0')}
            </div>
            <h3 className="mt-1.5 text-[13px] font-semibold text-ink">
              {event.eventType}
            </h3>
          </div>
          <StatusChip
            status={
              isFraud
                ? event.eventType === 'DOUBLE_PLEDGE_BLOCKED'
                  ? 'DOUBLE_PLEDGE_ATTEMPT'
                  : 'RECEIPT_HASH_MISMATCH'
                : event.eventType === 'PLEDGE_RELEASED'
                  ? 'released'
                  : 'verified'
            }
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-x-10 gap-y-2">
          <div>
            <div className="font-mono text-[9px] text-subtle">ACTOR</div>
            <div className="mt-1 font-mono text-[10px] font-semibold text-ink">
              {event.actorName}
            </div>
          </div>
          <div>
            <div className="font-mono text-[9px] text-subtle">LOCATION</div>
            <div className="mt-1 font-mono text-[10px] font-semibold text-ink">
              {event.location}
            </div>
          </div>
          <div>
            <div className="font-mono text-[9px] text-subtle">TIMESTAMP</div>
            <div className="mt-1 font-mono text-[10px] font-semibold text-ink">
              {formatDateTime(event.timestamp)}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 bg-code p-3 font-mono text-[9px] text-subtle">
          <span>
            PREV HASH{' '}
            <code className="ml-1 text-dim">
              {event.prevHash.slice(0, 14)}...{event.prevHash.slice(-6)}
            </code>
          </span>
          <span className="text-sm text-accent">→</span>
          <span>
            EVENT HASH{' '}
            <code className="ml-1 text-dim">
              {event.hash.slice(0, 14)}...{event.hash.slice(-6)}
            </code>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-dim hover:text-ink"
        >
          <Code2 className="h-3.5 w-3.5" />
          {expanded ? 'Hide' : 'View'} event JSON
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {expanded && (
          <div className="mt-3 space-y-2 border-t border-line pt-3">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
              <span className="w-20 font-mono text-[9px] text-subtle">PREV HASH</span>
              <HashDisplay hash={event.prevHash} truncate={false} />
            </div>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
              <span className="w-20 font-mono text-[9px] text-subtle">EVENT HASH</span>
              <HashDisplay hash={event.hash} truncate={false} />
            </div>
            <pre className="overflow-x-auto border border-line bg-canvas p-3 font-mono text-[10px] text-dim">
              {JSON.stringify(event.payload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
