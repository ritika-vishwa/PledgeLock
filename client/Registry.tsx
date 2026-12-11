import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import StatusPill from './StatusPill';
import type { Kpis, Receipt } from './types';
import { formatINR } from './utils/format';

interface Props {
  receipts: Receipt[];
  kpis: Kpis;
  /** Increments each time the global "/" shortcut asks for the search box. */
  focusSignal: number;
  onInspect: (receiptNumber: string) => void;
}

interface KpiCardProps {
  label: string;
  value: string;
  note: string;
  tone: 'emerald' | 'rose';
}

function KpiCard({ label, value, note, tone }: KpiCardProps) {
  const color = tone === 'emerald' ? 'text-emerald-400' : 'text-rose-400';
  return (
    <div className="panel pad">
      <p className="label">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${color}`}>{value}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{note}</p>
    </div>
  );
}

export default function Registry({ receipts, kpis, focusSignal, onInspect }: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSignal > 0) inputRef.current?.focus();
  }, [focusSignal]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return receipts;
    return receipts.filter((r) =>
      [r.receiptNumber, r.depositorName, r.warehouseId, r.commodity, r.status, r.activePledge?.lenderName ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [receipts, query]);

  return (
    <div className="stack">
      <div className="grid grid-cols-1 gap-[var(--gap)] sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Collateral locked" value={formatINR(kpis.totalLockedINR)} note={`${kpis.pledgedCount} receipts under lien`} tone="emerald" />
        <KpiCard label="Double-pledges blocked" value={String(kpis.blockedDoublePledges)} note="409 interlocks logged" tone="rose" />
        <KpiCard label="Tamper attempts" value={String(kpis.tamperAttempts)} note="422 hash mismatches logged" tone="rose" />
        <KpiCard label="Available receipts" value={`${kpis.availableCount} / ${receipts.length}`} note="Unencumbered and pledgeable" tone="emerald" />
      </div>

      <section className="panel" aria-label="Receipt registry">
        <div className="flex items-center gap-2 border-b border-zinc-800/80 px-3 py-2">
          <Search size={14} className="text-zinc-500" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setQuery('');
                e.currentTarget.blur();
              }
            }}
            placeholder="Search receipt, depositor, commodity, lender, status"
            aria-label="Search receipts"
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
          />
          <kbd className="rounded border border-zinc-700 px-1.5 font-mono text-[10px] text-zinc-500">/</kbd>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800/80 text-zinc-500">
                {['Receipt', 'Depositor', 'Warehouse', 'Commodity', 'Qty (MT)', 'Valuation', 'Status', 'Lien holder', ''].map((h) => (
                  <th key={h || 'action'} className="whitespace-nowrap px-3 py-2 text-xs font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.receiptNumber} className="border-b border-zinc-800/50 last:border-b-0 hover:bg-zinc-800/30">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-zinc-100">{r.receiptNumber}</td>
                  <td className="px-3 py-2 text-zinc-300">{r.depositorName}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-zinc-400">{r.warehouseId}</td>
                  <td className="px-3 py-2 text-zinc-300">{r.commodity}</td>
                  <td className="px-3 py-2 text-right font-mono text-xs tabular-nums text-zinc-300">{r.quantityMT.toLocaleString('en-IN')}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-xs tabular-nums text-zinc-300">{formatINR(r.valuationINR)}</td>
                  <td className="px-3 py-2"><StatusPill status={r.status} /></td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-400">{r.activePledge?.lenderName ?? '—'}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onInspect(r.receiptNumber)}
                      className="btn border-zinc-700 py-1 text-zinc-300 hover:border-accent hover:text-accent"
                    >
                      Inspect Chain
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
              <p className="text-sm text-zinc-300">No receipts match “{query}”</p>
              <button type="button" onClick={() => setQuery('')} className="btn border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                Clear search
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
