import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  CircleCheck,
  Code2,
  GitCommitHorizontal,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { errorMessage, fetchAudit } from '../api/client';
import { SectionLabel, Status } from '../components/TopBar';
import { formatTimestamp, shortHash } from '../utils/format';
import type { AuditResponse, CustodyEvent, WarehouseReceipt } from '../types/pledge';

interface CustodyLedgerPageProps {
  receipts: WarehouseReceipt[];
  activeReceiptNumber: string | null;
  onSelectReceipt: (receiptNumber: string) => void;
  resetCounter: number;
}

function eventDescription(event: CustodyEvent): string {
  switch (event.eventType) {
    case 'MINTED':
      return 'Warehouse receipt minted and canonical SHA-256 genesis fingerprint anchored.';
    case 'PLEDGE_APPROVED':
      return 'SHA-256 verified and ACTIVE lien inserted under MongoDB partial unique index.';
    case 'DOUBLE_PLEDGE_BLOCKED':
      return 'Competing pledge rejected at storage engine level (E11000 duplicate key).';
    case 'TAMPER_DETECTED':
      return 'Post-issuance field alteration rejected via SHA-256 genesis hash mismatch.';
    case 'PLEDGE_RELEASED':
      return 'Active lien marked RELEASED; receipt returned to AVAILABLE for clean re-pledging.';
    default:
      return 'Custody event recorded.';
  }
}

function eventTone(eventType: CustodyEvent['eventType']): 'green' | 'red' | 'amber' {
  if (eventType === 'DOUBLE_PLEDGE_BLOCKED' || eventType === 'TAMPER_DETECTED') return 'red';
  if (eventType === 'PLEDGE_RELEASED') return 'amber';
  return 'green';
}

export default function CustodyLedgerPage({
  receipts,
  activeReceiptNumber,
  onSelectReceipt,
  resetCounter,
}: CustodyLedgerPageProps) {
  const selectedNumber =
    activeReceiptNumber && receipts.some((r) => r.receiptNumber === activeReceiptNumber)
      ? activeReceiptNumber
      : (receipts[0]?.receiptNumber ?? '');

  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSeq, setExpandedSeq] = useState<number | null>(null);
  const [verifiedCount, setVerifiedCount] = useState<number>(0);
  const [verifying, setVerifying] = useState(false);
  const [verifiedComplete, setVerifiedComplete] = useState(false);
  const timerRef = useRef<number | null>(null);

  const stopAnimation = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (!selectedNumber) return;
    let active = true;
    stopAnimation();
    setLoading(true);
    setError(null);
    setVerifiedCount(0);
    setVerifying(false);
    setVerifiedComplete(false);
    setExpandedSeq(null);

    fetchAudit(selectedNumber)
      .then((data) => {
        if (active) setAudit(data);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      stopAnimation();
    };
  }, [selectedNumber, resetCounter]);

  const handleVerifyChain = async () => {
    if (!selectedNumber || verifying) return;
    stopAnimation();
    setVerifying(true);
    setVerifiedComplete(false);
    setVerifiedCount(0);

    try {
      const fresh = await fetchAudit(selectedNumber);
      setAudit(fresh);
      const total = fresh.events.length;
      if (total === 0) {
        setVerifying(false);
        setVerifiedComplete(true);
        return;
      }

      let step = 0;
      timerRef.current = window.setInterval(() => {
        step += 1;
        setVerifiedCount(step);
        if (step >= total) {
          stopAnimation();
          setVerifying(false);
          setVerifiedComplete(true);
        }
      }, 150);
    } catch (err) {
      setError(errorMessage(err));
      setVerifying(false);
    }
  };

  const events = audit?.events ?? [];
  const chainValid = audit?.chainVerification.valid ?? true;
  const lastEvent = events.at(-1);

  return (
    <main className="workspace wrap">
      <div className="workspace-heading">
        <div>
          <SectionLabel>WORKSPACE / CUSTODY LEDGER</SectionLabel>
          <h1>
            Custody Ledger<span className="green-text">.</span>
          </h1>
          <p>
            Immutable hash-linked history of every mint, pledge, fraud block, and lien release.
          </p>
        </div>
        <div className="heading-right">
          <Status tone={verifiedComplete ? (chainValid ? 'green' : 'red') : 'neutral'}>
            {verifiedComplete
              ? chainValid
                ? 'CHAIN VERIFIED'
                : 'CHAIN BROKEN'
              : 'AUDIT READY'}
          </Status>
          <span>{events.length} LINKED BLOCKS</span>
        </div>
      </div>

      <div className="ledger-toolbar panel">
        <div>
          <span className="micro">SELECT WAREHOUSE RECEIPT</span>
          <div className="select-wrap">
            <select
              value={selectedNumber}
              onChange={(e) => onSelectReceipt(e.target.value)}
            >
              {receipts.map((r) => (
                <option key={r.receiptNumber} value={r.receiptNumber}>
                  {r.receiptNumber} — {r.commodity} ({r.status})
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        <button
          type="button"
          className="button-primary"
          onClick={() => void handleVerifyChain()}
          disabled={loading || verifying || !selectedNumber}
        >
          <ShieldCheck size={16} />
          {verifying ? 'Verifying blocks…' : 'Verify Full Chain'}
        </button>
      </div>

      {error && (
        <div role="alert" className="alert-banner" style={{ marginBottom: 14 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="ledger-layout">
        <section className="panel timeline-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-icon">
                <GitCommitHorizontal size={18} />
              </span>
              <div>
                <h2>Chain of custody</h2>
                <p>Cryptographic block timeline for {selectedNumber}</p>
              </div>
            </div>
            <Status
              tone={
                verifiedComplete
                  ? chainValid
                    ? 'green'
                    : 'red'
                  : verifying
                    ? 'amber'
                    : 'neutral'
              }
            >
              {verifying
                ? `CHECKING ${verifiedCount}/${events.length}`
                : verifiedComplete
                  ? chainValid
                    ? `${audit?.chainVerification.checkedCount ?? events.length} BLOCKS VALID`
                    : `BROKEN AT #${audit?.chainVerification.brokenAtSequence}`
                  : 'NOT YET VERIFIED'}
            </Status>
          </div>

          <div className="timeline">
            {loading && events.length === 0 ? (
              <p style={{ color: '#92929a', fontSize: 12 }}>Loading custody blocks…</p>
            ) : (
              events.map((event, i) => {
                const isChecked = i < verifiedCount;
                const isBroken =
                  verifiedComplete &&
                  !chainValid &&
                  audit?.chainVerification.brokenAtSequence === event.sequence;
                const tone = eventTone(event.eventType);
                const isExpanded = expandedSeq === event.sequence;

                return (
                  <article className="timeline-item" key={event._id ?? event.sequence}>
                    <div
                      className={
                        isBroken
                          ? 'timeline-marker broken'
                          : isChecked
                            ? 'timeline-marker checked'
                            : 'timeline-marker'
                      }
                    >
                      {isBroken ? (
                        <ShieldAlert size={14} />
                      ) : isChecked ? (
                        <Check size={14} />
                      ) : (
                        String(event.sequence).padStart(2, '0')
                      )}
                    </div>

                    <div className="timeline-card">
                      <div className="timeline-head">
                        <div>
                          <span className="micro">
                            BLOCK #{String(event.sequence).padStart(2, '0')}
                          </span>
                          <h3>{event.eventType}</h3>
                        </div>
                        <Status tone={tone}>
                          {tone === 'red'
                            ? 'BLOCKED'
                            : tone === 'amber'
                              ? 'RELEASED'
                              : 'RECORDED'}
                        </Status>
                      </div>

                      <p>{eventDescription(event)}</p>

                      <div className="event-meta">
                        <span>
                          ACTOR <strong>{event.actorName}</strong>
                        </span>
                        <span>
                          TIMESTAMP <strong>{formatTimestamp(event.createdAt)}</strong>
                        </span>
                      </div>

                      <div className="event-hashes">
                        <span>
                          PREV HASH <code>{shortHash(event.previousHash, 14, 6)}</code>
                        </span>
                        <span className="hash-arrow">→</span>
                        <span>
                          EVENT HASH <code>{shortHash(event.eventHash, 14, 6)}</code>
                        </span>
                      </div>

                      <button
                        type="button"
                        className="json-button"
                        onClick={() =>
                          setExpandedSeq(isExpanded ? null : event.sequence)
                        }
                      >
                        <Code2 size={14} /> {isExpanded ? 'Hide' : 'View'} event JSON{' '}
                        <ChevronDown size={13} />
                      </button>

                      {isExpanded && (
                        <pre>
                          {JSON.stringify(
                            {
                              sequence: event.sequence,
                              eventType: event.eventType,
                              actorName: event.actorName,
                              previousHash: event.previousHash,
                              eventHash: event.eventHash,
                              payloadSnapshot: event.payloadSnapshot,
                            },
                            null,
                            2,
                          )}
                        </pre>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <aside className="ledger-side">
          <div className="panel chain-summary">
            <span className="panel-icon">
              <ShieldCheck size={19} />
            </span>
            <span className="micro">CHAIN SUMMARY</span>
            <h3>
              {verifiedComplete
                ? chainValid
                  ? 'Integrity verified.'
                  : 'Tamper detected.'
                : 'Every link matters.'}
            </h3>
            <p>
              {verifiedComplete
                ? chainValid
                  ? `Re-hashed all ${audit?.chainVerification.checkedCount ?? events.length} custody blocks and confirmed headHashMatches: ${String(audit?.headHashMatches)}.`
                  : `Chain verification failed at sequence ${audit?.chainVerification.brokenAtSequence}.`
                : 'Click "Verify Full Chain" to re-compute every SHA-256 block hash from genesis to head.'}
            </p>
            <div>
              <span>RECEIPT</span>
              <strong>{selectedNumber}</strong>
            </div>
            <div>
              <span>EVENTS</span>
              <strong>{String(events.length).padStart(2, '0')} BLOCKS</strong>
            </div>
            <div>
              <span>LAST EVENT</span>
              <strong>{lastEvent?.eventType ?? '—'}</strong>
            </div>
            <div>
              <span>HEAD LINK</span>
              <strong>{audit?.headHashMatches ? 'MATCHES RECEIPT' : 'CHECKING'}</strong>
            </div>
          </div>

          <div className="side-note">
            <CircleCheck size={16} />
            <p>
              Live verification recomputes every block&apos;s canonical SHA-256 hash on the
              server and confirms <code>previousHash === prior.eventHash</code>.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
