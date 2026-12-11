import { ShieldAlert, ShieldCheck } from 'lucide-react';
import HashDiff from './HashDiff';

interface Props {
  genesisHash: string;
  liveHash: string | null;
}

export default function LiveHashBox({ genesisHash, liveHash }: Props) {
  const state = liveHash === null ? 'pending' : liveHash === genesisHash ? 'match' : 'mismatch';
  const frame =
    state === 'match'
      ? 'border-emerald-500/40'
      : state === 'mismatch'
        ? 'animate-mismatch border-rose-500/70'
        : 'border-zinc-800';

  return (
    <section className={`rounded-md border bg-zinc-950/60 p-3 transition-colors ${frame}`} aria-label="Live hash comparison">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-medium text-zinc-300">Live hash comparison</h3>
        <span aria-live="polite">
          {state === 'match' && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
              <ShieldCheck size={11} aria-hidden /> HASH MATCH
            </span>
          )}
          {state === 'mismatch' && (
            <span className="inline-flex animate-pulse items-center gap-1 rounded-sm border border-rose-500/60 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
              <ShieldAlert size={11} aria-hidden /> HASH MISMATCH
            </span>
          )}
          {state === 'pending' && <span className="font-mono text-[10px] text-zinc-500">computing…</span>}
        </span>
      </div>
      <p className="label mb-0.5">Genesis hash · registry</p>
      <HashDiff value={genesisHash} />
      <p className="label mb-0.5 mt-2.5">Live computed · browser SHA-256</p>
      {liveHash ? <HashDiff value={liveHash} against={genesisHash} /> : <code className="font-mono text-[11px] text-zinc-600">—</code>}
    </section>
  );
}
