import { Check, Loader2, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { errorMessage, fetchAudit } from './api';
import HashDiff from './HashDiff';
import StatusPill from './StatusPill';
import type { AuditResponse, CustodyEvent, Receipt } from './types';
import { formatTimestamp } from './utils/format';

interface Props {
  receipts: Receipt[];
  receiptNumber: string | null;
  onSelect: (receiptNumber: string) => void;
}

interface Run {
  phase: 'idle' | 'fetching' | 'animating' | 'done';
  shown: number;
}

type BlockState = 'idle' | 'pending' | 'verified' | 'broken';

const TICK_MS = 150;
const IDLE_RUN: Run = { phase: 'idle', shown: 0 };

const MARKER: Record<string, string> = {
  DOUBLE_PLEDGE_BLOCKED: 'border-rose-500/60 text-rose-300',
  TAMPER_DETECTED: 'border-rose-500/60 text-rose-300',
  PLEDGE_APPROVED: 'border-emerald-500/60 text-emerald-300',
};

function VerifyBadge({ state }: { state: BlockState }) {
  if (state === 'verified') {
    return (
      <span className="animate-badge-in inline-flex items-center gap-1 rounded-sm border border-emerald-500/50 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
        <Check size={10} aria-hidden /> VERIFIED
      </span>
    );
  }
  if (state === 'broken') {
    return (
      <span className="animate-badge-in inline-flex items-center gap-1 rounded-sm border border-rose-500/60 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
        <X size={10} aria-hidden /> BROKEN
      </span>
    );
  }
  if (state === 'pending') return <span className="font-mono text-[10px] text-zinc-700">queued</span>;
  return null;
}

export default function AuditTimeline({ receipts, receiptNumber, onSelect }: Props) {
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState<Run>(IDLE_RUN);

  useEffect(() => {
    if (!receiptNumber) return;
    let cancelled = false;
    setLoading(true);
    setAudit(null);
    setRun(IDLE_RUN);
    fetchAudit(receiptNumber)
      .then((data) => {
        if (cancelled) return;
        setAudit(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [receiptNumber]);

  // Reveals one verification badge per tick, stopping at the first broken block.
  useEffect(() => {
    if (run.phase !== 'animating' || !audit) return;
    const { valid, brokenAtSequence } = audit.chainVerification;
    const brokenIndex = audit.events.findIndex((e) => e.sequence === brokenAtSequence);
    const total = valid || brokenIndex < 0 ? audit.events.length : brokenIndex + 1;
    const id = window.setInterval(() => {
      setRun((r) => (r.shown + 1 >= total ? { phase: 'done', shown: total } : { phase: 'animating', shown: r.shown + 1 }));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [run.phase, audit]);

  const verify = async () => {
    if (!receiptNumber) return;
    setRun({ phase: 'fetching', shown: 0 });
    try {
      const fresh = await fetchAudit(receiptNumber);
      setAudit(fresh);
      setError(null);
      setRun({ phase: 'animating', shown: 0 });
    } catch (err) {
      setError(errorMessage(err));
      setRun(IDLE_RUN);
    }
  };

  const blockState = (event: CustodyEvent, index: number): BlockState => {
    if (run.phase === 'idle' || run.phase === 'fetching' || !audit) return 'idle';
    if (index >= run.shown) return 'pending';
    const { valid, brokenAtSequence } = audit.chainVerification;
    return !valid && event.sequence === brokenAtSequence ? 'broken' : 'verified';
  };

  const busy = run.phase === 'fetching' || run.phase === 'animating';

  return (
    <div className="stack">
      <section className="panel pad flex flex-wrap items-end justify-between gap-3" aria-label="Receipt selector">
        <div className="min-w-64 flex-1">
          <label htmlFor="ledger-receipt" className="label mb-1 block">Receipt</label>
          <select
            id="ledger-receipt"
            className="field max-w-md"
            value={receiptNumber ?? ''}
            onChange={(e) => onSelect(e.target.value)}
          >
            {receipts.map((r) => (
              <option key={r.receiptNumber} value={r.receiptNumber}>
                {r.receiptNumber} · {r.commodity}
              </option>
            ))}
          </select>
        </div>
        {audit && (
          <div className="flex items-center gap-3 font-mono text-xs text-zinc-400">
            <StatusPill status={audit.receipt.status} />
            <span>{audit.events.length} blocks</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => void verify()}
          disabled={!audit || busy}
          className="btn border-accent bg-accent/10 text-accent hover:bg-accent/20"
        >
          {busy ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <ShieldCheck size={13} aria-hidden />}
          Verify Full Chain
        </button>
      </section>

      {error && (
        <p role="alert" className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}
      {loading && (
        <p className="flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 size={14} className="animate-spin" aria-hidden /> Loading custody chain…
        </p>
      )}

      {audit && run.phase === 'done' && (
        audit.chainVerification.valid ? (
          <p className="animate-result-in flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
            <ShieldCheck size={15} aria-hidden />
            Chain intact. {audit.events.length} blocks re-hashed and linked
            {audit.headHashMatches ? '; head hash matches the registry.' : '.'}
          </p>
        ) : (
          <p className="animate-result-in flex items-center gap-2 rounded border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            <ShieldAlert size={15} aria-hidden />
            Chain broken at block #{audit.chainVerification.brokenAtSequence}. Later blocks cannot be trusted.
          </p>
        )
      )}

      {audit && (
        <ol aria-label="Custody chain">
          {audit.events.map((event, i) => {
            const state = blockState(event, i);
            const previous = i > 0 ? audit.events[i - 1] : null;
            const isLast = i === audit.events.length - 1;
            const linkTone = state === 'verified' ? 'bg-emerald-500/60' : state === 'broken' ? 'bg-rose-500/60' : 'bg-zinc-700';
            return (
              <li key={event.sequence} className="relative pb-4 pl-12 last:pb-0">
                {!isLast && <span aria-hidden className={`absolute bottom-0 left-4 top-9 w-px transition-colors duration-200 ${linkTone}`} />}
                <span
                  aria-hidden
                  className={`absolute left-0 top-2 flex h-8 w-8 items-center justify-center rounded-full border bg-zinc-950 font-mono text-[11px] ${MARKER[event.eventType] ?? 'border-zinc-700 text-zinc-400'}`}
                >
                  {String(event.sequence).padStart(2, '0')}
                </span>
                <article
                  className={`panel pad transition-colors ${state === 'broken' ? 'border-rose-500/60' : state === 'verified' ? 'border-emerald-500/30' : ''}`}
                >
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={event.eventType} />
                      <span className="text-sm text-zinc-300">{event.actorName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <time dateTime={event.createdAt} className="font-mono text-xs text-zinc-500">
                        {formatTimestamp(event.createdAt)}
                      </time>
                      <VerifyBadge state={state} />
                    </div>
                  </header>
                  <div className="mt-2 space-y-1.5">
                    <div>
                      <p className="label">previousHash</p>
                      <HashDiff
                        value={event.previousHash}
                        against={previous && (state === 'verified' || state === 'broken') ? previous.eventHash : null}
                      />
                    </div>
                    <div>
                      <p className="label">eventHash</p>
                      <HashDiff value={event.eventHash} className="text-zinc-100!" />
                    </div>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-zinc-500 hover:text-zinc-300">Payload snapshot</summary>
                    <pre className="mt-1.5 overflow-x-auto rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-[11px] text-zinc-400">
                      {JSON.stringify(event.payloadSnapshot, null, 2)}
                    </pre>
                  </details>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
