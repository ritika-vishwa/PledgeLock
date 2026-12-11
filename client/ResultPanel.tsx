import { Ban, Check, CircleDot, Loader2, Minus, ShieldAlert, ShieldCheck, ShieldX, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PledgeOutcome } from './types';
import { formatINR, formatTimestamp, shortHash } from './utils/format';
import DataRow from './DataRow';
import HashDiff from './HashDiff';

interface Props {
  outcome: PledgeOutcome | null;
  pending: boolean;
  receiptNumber: string | null;
  onInspect: (receiptNumber: string) => void;
}

type GateState = 'idle' | 'running' | 'pass' | 'fail' | 'skipped';

const GATES = [
  { name: 'Integrity gate', code: '422' },
  { name: 'Uniqueness gate', code: '409' },
  { name: 'Atomic lock', code: '200' },
];

function gateStates(outcome: PledgeOutcome | null, pending: boolean): GateState[] {
  if (pending) return ['running', 'running', 'running'];
  switch (outcome?.kind) {
    case 'approved':
      return ['pass', 'pass', 'pass'];
    case 'tamper':
      return ['fail', 'skipped', 'skipped'];
    case 'double-pledge':
    case 'unavailable':
      return ['pass', 'fail', 'skipped'];
    default:
      return ['idle', 'idle', 'idle'];
  }
}

function GateIcon({ state }: { state: GateState }) {
  switch (state) {
    case 'running':
      return <Loader2 size={13} className="animate-spin text-zinc-400" aria-hidden />;
    case 'pass':
      return <Check size={13} className="text-emerald-400" aria-hidden />;
    case 'fail':
      return <X size={13} className="text-rose-400" aria-hidden />;
    case 'skipped':
      return <Minus size={13} className="text-zinc-600" aria-hidden />;
    default:
      return <CircleDot size={13} className="text-zinc-700" aria-hidden />;
  }
}

function GateStrip({ outcome, pending }: { outcome: PledgeOutcome | null; pending: boolean }) {
  const states = gateStates(outcome, pending);
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Interlock gates">
      {GATES.map((g, i) => (
        <li
          key={g.name}
          className={`flex items-center justify-between rounded border px-2.5 py-2 transition-colors ${
            states[i] === 'fail'
              ? 'border-rose-500/50 bg-rose-500/10'
              : states[i] === 'pass'
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-zinc-800 bg-zinc-950/40'
          }`}
        >
          <span className={`text-xs ${states[i] === 'skipped' ? 'text-zinc-600' : 'text-zinc-300'}`}>{g.name}</span>
          <span className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-zinc-600">{g.code}</span>
            <GateIcon state={states[i]} />
          </span>
        </li>
      ))}
    </ol>
  );
}

function Card({ tone, children }: { tone: 'emerald' | 'rose'; children: ReactNode }) {
  const style = tone === 'emerald' ? 'border-emerald-500/50 bg-emerald-500/[0.04]' : 'border-rose-500/60 bg-rose-500/[0.05]';
  return <section className={`animate-result-in rounded-md border ${style}`}>{children}</section>;
}

function CardHeader({ tone, icon, title, code }: { tone: 'emerald' | 'rose'; icon: ReactNode; title: string; code: string }) {
  const style = tone === 'emerald' ? 'border-emerald-500/30 text-emerald-300' : 'border-rose-500/40 text-rose-300';
  return (
    <header className={`flex items-center justify-between border-b px-4 py-3 ${style}`}>
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </h3>
      <span className="rounded-sm border border-current/40 px-1.5 py-0.5 font-mono text-[10px] font-semibold">HTTP {code}</span>
    </header>
  );
}

function InspectButton({ receiptNumber, onInspect }: { receiptNumber: string; onInspect: (n: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onInspect(receiptNumber)}
      className="btn border-zinc-700 text-zinc-300 hover:bg-zinc-800"
    >
      Inspect chain
    </button>
  );
}

export default function ResultPanel({ outcome, pending, receiptNumber, onInspect }: Props) {
  return (
    <div className="stack">
      <GateStrip outcome={outcome} pending={pending} />

      {!outcome && !pending && (
        <div className="panel pad flex min-h-48 flex-col items-center justify-center gap-1 text-center">
          <p className="text-sm text-zinc-300">No pledge executed yet</p>
          <p className="max-w-sm text-xs text-zinc-500">
            Review the collateral and execute, or run a fraud simulation from the bar below.
          </p>
        </div>
      )}

      {pending && (
        <div className="panel pad flex min-h-48 items-center justify-center gap-2 text-sm text-zinc-400">
          <Loader2 size={16} className="animate-spin" aria-hidden /> Running interlock checks…
        </div>
      )}

      {!pending && outcome?.kind === 'approved' && (
        <Card tone="emerald">
          <CardHeader tone="emerald" icon={<ShieldCheck size={16} aria-hidden />} title="Lien certificate issued" code="200" />
          <dl className="px-4 py-2">
            <DataRow label="Receipt" mono>{outcome.certificate.receiptNumber}</DataRow>
            <DataRow label="Lender">{outcome.certificate.lenderName}</DataRow>
            <DataRow label="Loan amount" mono>{formatINR(outcome.certificate.loanAmountINR)}</DataRow>
            <DataRow label="Locked at" mono>{formatTimestamp(outcome.certificate.pledgedAt)}</DataRow>
            <DataRow label="Genesis hash"><HashDiff value={outcome.certificate.genesisHash} against={outcome.certificate.genesisHash} /></DataRow>
            <DataRow label="Lien certificate"><HashDiff value={outcome.certificate.lienCertificateHash} against={outcome.certificate.lienCertificateHash} /></DataRow>
            <DataRow label="Custody block" mono>#{String(outcome.sequence).padStart(2, '0')} · {shortHash(outcome.eventHash)}</DataRow>
          </dl>
          <footer className="flex items-center justify-between border-t border-emerald-500/20 px-4 py-3">
            <p className="text-xs text-zinc-400">Receipt is locked. Further pledges are blocked.</p>
            <InspectButton receiptNumber={outcome.certificate.receiptNumber} onInspect={onInspect} />
          </footer>
        </Card>
      )}

      {!pending && outcome?.kind === 'double-pledge' && (
        <Card tone="rose">
          <CardHeader tone="rose" icon={<ShieldX size={16} aria-hidden />} title="Double-pledge interlock" code="409" />
          <p className="px-4 pt-3 text-sm text-rose-100">{outcome.message}</p>
          <dl className="px-4 py-2">
            <DataRow label="Prior lender">{outcome.activePledge.lenderName}</DataRow>
            <DataRow label="Prior loan" mono>{formatINR(outcome.activePledge.loanAmountINR)}</DataRow>
            <DataRow label="Locked at" mono>{formatTimestamp(outcome.activePledge.pledgedAt)}</DataRow>
            <DataRow label="Lien hash"><HashDiff value={outcome.activePledge.lienCertificateHash} against={outcome.activePledge.lienCertificateHash} /></DataRow>
            <DataRow label="Attempted by">{outcome.attemptedBy}</DataRow>
            <DataRow label="Custody block" mono>DOUBLE_PLEDGE_BLOCKED · {shortHash(outcome.eventHash)}</DataRow>
          </dl>
          <footer className="flex items-center justify-between border-t border-rose-500/25 px-4 py-3">
            <p className="text-xs text-zinc-400">No funds released. Attempt written to the ledger.</p>
            {receiptNumber && <InspectButton receiptNumber={receiptNumber} onInspect={onInspect} />}
          </footer>
        </Card>
      )}

      {!pending && outcome?.kind === 'tamper' && (
        <Card tone="rose">
          <CardHeader tone="rose" icon={<ShieldAlert size={16} aria-hidden />} title="Tamper interlock" code="422" />
          <div className="space-y-3 px-4 py-3">
            <div>
              <p className="label mb-0.5">Expected · registry genesis hash</p>
              <HashDiff value={outcome.expectedHash} />
            </div>
            <div>
              <p className="label mb-0.5">Received · hash of submitted fields</p>
              <HashDiff value={outcome.submittedHash} against={outcome.expectedHash} />
            </div>
            {outcome.fieldDiffs.length > 0 && (
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-1 pr-3 font-normal">Field</th>
                    <th className="py-1 pr-3 font-normal">Registry</th>
                    <th className="py-1 font-normal">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {outcome.fieldDiffs.map((d) => (
                    <tr key={d.field} className="border-b border-zinc-800/60 last:border-b-0">
                      <td className="py-1.5 pr-3 text-zinc-300">{d.field}</td>
                      <td className="py-1.5 pr-3 text-emerald-300">{String(d.expected)}</td>
                      <td className="py-1.5 font-semibold text-rose-300">{String(d.submitted)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <footer className="flex items-center justify-between border-t border-rose-500/25 px-4 py-3">
            <p className="text-xs text-zinc-400">
              Rejected before any lock. Logged as TAMPER_DETECTED · {shortHash(outcome.eventHash, 6)}
            </p>
            {receiptNumber && <InspectButton receiptNumber={receiptNumber} onInspect={onInspect} />}
          </footer>
        </Card>
      )}

      {!pending && outcome?.kind === 'unavailable' && (
        <Card tone="rose">
          <CardHeader tone="rose" icon={<Ban size={16} aria-hidden />} title="Receipt not available" code="409" />
          <p className="px-4 py-3 text-sm text-rose-100">{outcome.message}</p>
        </Card>
      )}

      {!pending && outcome?.kind === 'error' && (
        <Card tone="rose">
          <CardHeader tone="rose" icon={<ShieldAlert size={16} aria-hidden />} title="Request failed" code="ERR" />
          <p className="px-4 py-3 text-sm text-rose-100">{outcome.message}</p>
        </Card>
      )}
    </div>
  );
}
