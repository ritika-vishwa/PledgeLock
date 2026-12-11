import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Database,
  Fingerprint,
  LockKeyhole,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { errorMessage, releasePledge } from '../api/client';
import { SectionLabel, Status } from '../components/TopBar';
import { formatCrores, formatINR, getRoleConfig } from '../utils/format';
import type { Kpis, RoleId, WarehouseReceipt } from '../types/pledge';

interface RegistryPageProps {
  receipts: WarehouseReceipt[];
  kpis: Kpis;
  role: RoleId;
  focusSearchSignal: number;
  onRefresh: () => Promise<void>;
  onInspectChain: (receiptNumber: string) => void;
}

export default function RegistryPage({
  receipts,
  kpis,
  role,
  focusSearchSignal,
  onRefresh,
  onInspectChain,
}: RegistryPageProps) {
  const [query, setQuery] = useState('');
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearchSignal > 0) {
      searchRef.current?.focus();
    }
  }, [focusSearchSignal]);

  const filtered = receipts.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const haystack = [
      r.receiptNumber,
      r.commodity,
      r.warehouseId,
      r.depositorName,
      r.status,
      r.activePledge?.lenderName ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const handleRelease = async (receiptNumber: string) => {
    setReleasingId(receiptNumber);
    setReleaseError(null);
    try {
      const actor = getRoleConfig(role).lenderName;
      await releasePledge(receiptNumber, actor);
      await onRefresh();
    } catch (err) {
      setReleaseError(errorMessage(err));
    } finally {
      setReleasingId(null);
    }
  };

  const metrics = [
    {
      label: 'COLLATERAL LOCKED',
      value: formatCrores(kpis.totalCollateralLockedINR),
      detail: 'Across active pledged e-NWRs',
      icon: LockKeyhole,
    },
    {
      label: 'ACTIVE LIENS',
      value: String(kpis.activeLiens).padStart(2, '0'),
      detail: 'Enforced by partial unique index',
      icon: ShieldCheck,
    },
    {
      label: 'DOUBLE-PLEDGES BLOCKED',
      value: String(kpis.doublePledgesBlocked).padStart(2, '0'),
      detail: 'Stopped via MongoDB E11000',
      icon: ShieldAlert,
    },
    {
      label: 'TAMPERS PREVENTED',
      value: String(kpis.tamperAttemptsPrevented).padStart(2, '0'),
      detail: 'Stopped via SHA-256 mismatch',
      icon: Fingerprint,
    },
  ];

  return (
    <main className="workspace wrap">
      <div className="workspace-heading">
        <div>
          <SectionLabel>WORKSPACE / REGISTRY</SectionLabel>
          <h1>
            Receipt Registry<span className="green-text">.</span>
          </h1>
          <p>
            Real-time view of collateral status, active MongoDB liens, and fraud prevention
            metrics.
          </p>
        </div>
        <div className="heading-right">
          <Status>LIVE MONGODB</Status>
          <span>{receipts.length} REGISTERED e-NWRs</span>
        </div>
      </div>

      <div className="metric-grid">
        {metrics.map(({ label, value, detail, icon: Icon }) => (
          <article className="panel metric" key={label}>
            <div>
              <span>{label}</span>
              <Icon size={17} />
            </div>
            <strong className="tabular-nums">{value}</strong>
            <p>
              <span className="green-dot" /> {detail}
            </p>
          </article>
        ))}
      </div>

      {releaseError && (
        <div role="alert" className="alert-banner" style={{ marginBottom: 14 }}>
          <span>{releaseError}</span>
          <button type="button" onClick={() => setReleaseError(null)}>
            Dismiss
          </button>
        </div>
      )}

      <section className="panel registry-panel">
        <div className="registry-header">
          <div>
            <h2>Warehouse receipts</h2>
            <p>Search receipts, release active liens for re-pledging, or inspect custody chains</p>
          </div>
          <label className="search-field">
            <Search size={15} />
            <span className="sr-only">Search receipts</span>
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search receipts, commodity, lender…"
            />
            <kbd>/</kbd>
          </label>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>RECEIPT ID</th>
                <th>COMMODITY / WAREHOUSE</th>
                <th>QUANTITY</th>
                <th>ACTIVE LIEN HOLDER</th>
                <th>VALUATION</th>
                <th>STATUS</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const statusTone =
                  row.status === 'PLEDGED'
                    ? 'green'
                    : row.status === 'RELEASED'
                      ? 'amber'
                      : 'neutral';

                return (
                  <tr key={row.receiptNumber}>
                    <td>
                      <span className="receipt-cell">
                        <Database size={15} />
                        {row.receiptNumber}
                      </span>
                    </td>
                    <td>
                      <strong>{row.commodity}</strong>
                      <small>
                        {row.warehouseId} · {row.depositorName}
                      </small>
                    </td>
                    <td className="tabular-nums">{row.quantityMT.toLocaleString('en-IN')} MT</td>
                    <td>
                      {row.activePledge ? (
                        <>
                          <strong>{row.activePledge.lenderName}</strong>
                          <small>{formatINR(row.activePledge.loanAmountINR)} loan</small>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="table-value">{formatINR(row.valuationINR)}</td>
                    <td>
                      <Status tone={statusTone}>{row.status}</Status>
                    </td>
                    <td>
                      <div className="table-actions">
                        {row.status === 'PLEDGED' && (
                          <button
                            type="button"
                            className="release-btn"
                            disabled={releasingId === row.receiptNumber}
                            onClick={() => void handleRelease(row.receiptNumber)}
                            title="Mark ACTIVE pledge as RELEASED so the receipt can be cleanly re-pledged"
                          >
                            {releasingId === row.receiptNumber ? 'Releasing…' : 'Release Lien'}
                          </button>
                        )}
                        <a
                          className="table-link"
                          href={`/ledger?receipt=${encodeURIComponent(row.receiptNumber)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onInspectChain(row.receiptNumber);
                          }}
                        >
                          Inspect Chain <ArrowRight size={13} />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!filtered.length && (
            <div className="no-results">No warehouse receipts match &ldquo;{query}&rdquo;.</div>
          )}
        </div>

        <div className="table-footer">
          <span>
            SHOWING {filtered.length} OF {receipts.length} RECEIPTS
          </span>
          <span>PARTIAL UNIQUE INDEX: &#123; status: &apos;ACTIVE&apos; &#125;</span>
        </div>
      </section>

      <div className="workspace-foot">
        <span>
          <ShieldCheck size={14} /> LIVE MONGODB ATLAS STATE · RELEASE A LIEN TO TEST CLEAN
          RE-PLEDGING
        </span>
        <span>PRESS / TO SEARCH</span>
      </div>
    </main>
  );
}
