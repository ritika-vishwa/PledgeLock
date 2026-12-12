import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  FileText,
  Fingerprint,
  Loader2,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  X,
} from 'lucide-react';
import { generateIncidentBrief, submitPledge } from '../api/client';
import { SectionLabel, Status } from '../components/TopBar';
import { computeGenesisHashClient } from '../utils/browserHash';
import { formatINR, formatTimestamp, getRoleConfig, shortHash } from '../utils/format';
import type { PledgeOutcome, RoleId, WarehouseReceipt } from '../types/pledge';

interface PledgeTerminalPageProps {
  receipts: WarehouseReceipt[];
  activeReceiptNumber: string | null;
  onSelectReceipt: (receiptNumber: string) => void;
  role: RoleId;
  onRoleChange: (role: RoleId) => void;
  onRefresh: () => Promise<void>;
  onInspectLedger: (receiptNumber: string) => void;
  resetCounter: number;
}

type ScenarioKind = 'clean' | 'double' | 'tampered' | null;

export default function PledgeTerminalPage({
  receipts,
  activeReceiptNumber,
  onSelectReceipt,
  role,
  onRoleChange,
  onRefresh,
  onInspectLedger,
  resetCounter,
}: PledgeTerminalPageProps) {
  const selectedReceipt = useMemo(
    () =>
      receipts.find((r) => r.receiptNumber === activeReceiptNumber) ??
      receipts.find((r) => r.receiptNumber === 'WR-2026-8841') ??
      receipts[0],
    [receipts, activeReceiptNumber],
  );

  const [warehouseId, setWarehouseId] = useState('');
  const [commodity, setCommodity] = useState('');
  const [quantityMT, setQuantityMT] = useState('');
  const [loanAmountINR, setLoanAmountINR] = useState('');
  const [liveHash, setLiveHash] = useState('');
  const [outcome, setOutcome] = useState<PledgeOutcome | null>(null);
  const [scenario, setScenario] = useState<ScenarioKind>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [briefLoading, setBriefLoading] = useState(false);
  const [incidentBrief, setIncidentBrief] = useState<{
    brief: string;
    source: 'featherless-ai' | 'deterministic-fallback';
  } | null>(null);

  // Sync form fields whenever selected receipt changes or demo is reset
  useEffect(() => {
    if (!selectedReceipt) return;
    setWarehouseId(selectedReceipt.warehouseId);
    setCommodity(selectedReceipt.commodity);
    setQuantityMT(String(selectedReceipt.quantityMT));
    setLoanAmountINR(String(Math.round(selectedReceipt.valuationINR * 0.7)));
  }, [selectedReceipt?.receiptNumber, resetCounter]);

  useEffect(() => {
    if (resetCounter > 0) {
      setOutcome(null);
      setScenario(null);
      setReviewOpen(false);
      setIncidentBrief(null);
    }
  }, [resetCounter]);

  useEffect(() => {
    setIncidentBrief(null);
    setBriefLoading(false);
  }, [outcome]);

  // Compute live SHA-256 fingerprint on every keystroke
  useEffect(() => {
    if (!selectedReceipt) return;
    let active = true;
    computeGenesisHashClient({
      receiptNumber: selectedReceipt.receiptNumber,
      warehouseId,
      commodity,
      quantityMT,
    }).then((hash) => {
      if (active) setLiveHash(hash);
    });
    return () => {
      active = false;
    };
  }, [selectedReceipt?.receiptNumber, warehouseId, commodity, quantityMT]);

  if (!selectedReceipt) {
    return (
      <main className="workspace wrap">
        <div className="panel" style={{ padding: 32 }}>
          <p>No warehouse receipts loaded yet. Click Reset Demo to seed sample e-NWRs.</p>
        </div>
      </main>
    );
  }

  const roleConfig = getRoleConfig(role);
  const genesisHash = selectedReceipt.genesisHash;
  const mismatch = Boolean(genesisHash && liveHash && genesisHash !== liveHash);
  const qtyNum = Number(quantityMT);
  const loanNum = Number(loanAmountINR);
  const ltv =
    selectedReceipt.valuationINR > 0 && Number.isFinite(loanNum) && loanNum > 0
      ? Math.round((loanNum / selectedReceipt.valuationINR) * 100)
      : 0;

  const canSubmit =
    roleConfig.canPledge &&
    !submitting &&
    Boolean(warehouseId.trim()) &&
    Boolean(commodity.trim()) &&
    Number.isFinite(qtyNum) &&
    qtyNum > 0 &&
    Number.isFinite(loanNum) &&
    loanNum > 0;

  const executePledgeRequest = async (override?: {
    receipt?: WarehouseReceipt;
    roleId?: RoleId;
    warehouseId?: string;
    commodity?: string;
    quantityMT?: number;
    loanAmountINR?: number;
  }) => {
    const targetReceipt = override?.receipt ?? selectedReceipt;
    const targetRole = getRoleConfig(override?.roleId ?? role);
    if (!targetRole.canPledge || !targetRole.lenderId) return;

    setSubmitting(true);
    setReviewOpen(false);
    try {
      const result = await submitPledge({
        receiptNumber: targetReceipt.receiptNumber,
        warehouseId: override?.warehouseId ?? warehouseId,
        commodity: override?.commodity ?? commodity,
        quantityMT: override?.quantityMT ?? Number(quantityMT),
        lenderId: targetRole.lenderId,
        lenderName: targetRole.lenderName,
        loanAmountINR: override?.loanAmountINR ?? Number(loanAmountINR),
      });
      setOutcome(result);
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const runSimulation = async (kind: Exclude<ScenarioKind, null>) => {
    const target =
      receipts.find((r) => r.receiptNumber === 'WR-2026-8841') ?? selectedReceipt;
    onSelectReceipt(target.receiptNumber);
    setScenario(kind);

    const defaultLoan = Math.round(target.valuationINR * 0.7);
    const nextQty = kind === 'tampered' ? target.quantityMT + 300 : target.quantityMT;
    const nextRole: RoleId = kind === 'double' ? 'LENDER_B' : 'LENDER_A';

    onRoleChange(nextRole);
    setWarehouseId(target.warehouseId);
    setCommodity(target.commodity);
    setQuantityMT(String(nextQty));
    setLoanAmountINR(String(defaultLoan));

    await executePledgeRequest({
      receipt: target,
      roleId: nextRole,
      warehouseId: target.warehouseId,
      commodity: target.commodity,
      quantityMT: nextQty,
      loanAmountINR: defaultLoan,
    });
  };

  const statusTone =
    selectedReceipt.status === 'PLEDGED'
      ? 'amber'
      : selectedReceipt.status === 'AVAILABLE'
        ? 'green'
        : 'neutral';

  const renderBriefControl = (payload: Record<string, unknown>) => (
    <div className="mt-4">
      <button
        type="button"
        disabled={briefLoading}
        onClick={async () => {
          setBriefLoading(true);
          try {
            const res = await generateIncidentBrief({
              ...payload,
              timestamp: new Date().toISOString(),
            });
            setIncidentBrief(res);
          } finally {
            setBriefLoading(false);
          }
        }}
        className="inline-flex items-center gap-2 border border-rose-500/40 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100 hover:border-rose-400 disabled:opacity-60"
      >
        {briefLoading ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
        {briefLoading ? 'Generating WDRA Incident Brief...' : 'Generate WDRA Incident Brief'}
      </button>

      {incidentBrief && (
        <div className="mt-3 border border-zinc-800 bg-zinc-950 p-3.5 text-left">
          <div className="mb-2 flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              WDRA INCIDENT BRIEF
            </span>
            {incidentBrief.source === 'featherless-ai' && (
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] text-emerald-400">
                POWERED BY FEATHERLESS AI
              </span>
            )}
          </div>
          <div className="whitespace-pre-line font-mono text-xs leading-relaxed text-zinc-200">
            {incidentBrief.brief}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <main className="workspace wrap">
      <div className="workspace-heading">
        <div>
          <SectionLabel>WORKSPACE / PLEDGE TERMINAL</SectionLabel>
          <h1>
            Pledge Terminal<span className="green-text">.</span>
          </h1>
          <p>
            Verify canonical SHA-256 receipt integrity and execute a collateral pledge against
            MongoDB&apos;s partial unique index.
          </p>
        </div>
        <div className="heading-right">
          <Status tone={statusTone}>{selectedReceipt.status}</Status>
          <span>SESSION / {selectedReceipt.receiptNumber}</span>
        </div>
      </div>

      <div className="terminal-grid">
        <section className="panel terminal-form">
          <div className="panel-heading">
            <div>
              <span className="panel-icon">
                <FileCheck2 size={17} />
              </span>
              <div>
                <h2>Receipt details</h2>
                <p>Edit collateral fields to observe live SHA-256 tamper detection</p>
              </div>
            </div>
            <span className="panel-index">01 / INPUT</span>
          </div>

          <div className="form-body">
            <label className="field-label">
              WAREHOUSE RECEIPT <span>SELECT e-NWR</span>
              <div className="select-wrap">
                <select
                  value={selectedReceipt.receiptNumber}
                  onChange={(e) => {
                    onSelectReceipt(e.target.value);
                    setOutcome(null);
                    setScenario(null);
                  }}
                >
                  {receipts.map((r) => (
                    <option key={r.receiptNumber} value={r.receiptNumber}>
                      {r.receiptNumber} — {r.commodity} ({r.status})
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
            </label>

            <div className="field-grid">
              <label className="field-label">
                COMMODITY
                <input
                  value={commodity}
                  onChange={(e) => {
                    setCommodity(e.target.value);
                    setScenario(null);
                  }}
                />
              </label>

              <label className="field-label">
                QUANTITY <span>METRIC TONNES</span>
                <div className="input-suffix">
                  <input
                    type="number"
                    min="1"
                    value={quantityMT}
                    onChange={(e) => {
                      setQuantityMT(e.target.value);
                      setScenario(null);
                    }}
                  />
                  <b>MT</b>
                </div>
              </label>
            </div>

            <div className="field-grid">
              <label className="field-label">
                WAREHOUSE ID
                <input
                  value={warehouseId}
                  onChange={(e) => {
                    setWarehouseId(e.target.value);
                    setScenario(null);
                  }}
                />
              </label>

              <label className="field-label">
                LOAN AMOUNT <span>INDIAN RUPEES</span>
                <div className="input-suffix">
                  <span>₹</span>
                  <input
                    type="number"
                    min="1"
                    value={loanAmountINR}
                    onChange={(e) => setLoanAmountINR(e.target.value)}
                  />
                  <b>INR</b>
                </div>
              </label>
            </div>

            <div className="ltv-row">
              <span>
                Estimated LTV vs. {formatINR(selectedReceipt.valuationINR)} valuation
              </span>
              <strong>
                {ltv}% <small>loan-to-value</small>
              </strong>
            </div>

            <div className="hash-panel">
              <div className="hash-title">
                <span>
                  <Fingerprint size={16} /> LIVE SHA-256 FINGERPRINT
                </span>
                <Status tone={mismatch ? 'red' : 'green'}>
                  {mismatch ? 'MISMATCH' : 'MATCH'}
                </Status>
              </div>
              <div className="hash-line">
                <span>GENESIS</span>
                <code>{genesisHash}</code>
              </div>
              <div className="hash-line">
                <span>LIVE</span>
                <code className={mismatch ? 'red-text' : 'green-text'}>
                  {liveHash || 'Calculating…'}
                </code>
              </div>
              <div className="hash-help">
                <span className={mismatch ? 'red-text' : 'green-text'}>●</span>{' '}
                {mismatch
                  ? 'Submitted fields diverge from the genesis SHA-256 digest — server will reject with 422.'
                  : 'Submitted fields reproduce the exact canonical genesis SHA-256 digest.'}
              </div>
            </div>

            <button
              type="button"
              className="button-primary execute"
              disabled={!canSubmit}
              onClick={() => setReviewOpen(true)}
            >
              {!roleConfig.canPledge
                ? 'Switch role to SBI or HDFC to execute pledge'
                : submitting
                  ? 'Executing atomic pledge…'
                  : 'Review & execute pledge'}
              <ArrowRight size={16} />
            </button>

            <div className="under-button">
              <LockKeyhole size={12} /> ACTING AS {roleConfig.lenderName.toUpperCase()} · ATOMIC
              MONGODB INTERLOCK
            </div>
          </div>
        </section>

        <section className="panel result-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-icon">
                <ShieldCheck size={17} />
              </span>
              <div>
                <h2>Execution result</h2>
                <p>Live HTTP response &amp; deterministic enforcement trace</p>
              </div>
            </div>
            <span className="panel-index">02 / OUTPUT</span>
          </div>

          {!outcome ? (
            <div className="empty-result">
              <div className="empty-icon">
                <ShieldCheck size={34} />
              </div>
              <span className="micro">AWAITING EXECUTION</span>
              <h3>Ready when you are.</h3>
              <p>
                Execute a pledge manually or use the 1-Click Fraud Simulation Bar below to test
                Vector 1 (Tamper) and Vector 2 (Double-Pledge).
              </p>
              <div className="empty-line" />
              <span>LIVE API RESPONSE WILL APPEAR HERE</span>
            </div>
          ) : outcome.kind === 'approved' ? (
            <div className="result-content result-success">
              <div className="result-icon">
                <ShieldCheck size={27} />
              </div>
              <div className="result-title-row">
                <span>LIEN CERTIFICATE ISSUED</span>
                <Status tone="green">200 OK</Status>
              </div>
              <h3>Collateral pledge approved</h3>
              <p>
                Canonical SHA-256 verified and ACTIVE lien inserted into MongoDB. Competing pledges
                for this receipt are now blocked by the partial unique index.
              </p>
              <div className="result-code">
                {outcome.code} · {shortHash(outcome.lienCertificate.lienCertificateHash, 16, 10)}
              </div>
              <div className="result-details">
                <span>
                  RECEIPT <b>{outcome.lienCertificate.receiptNumber}</b>
                </span>
                <span>
                  LENDER <b>{outcome.lienCertificate.lenderName}</b>
                </span>
                <span>
                  LOAN AMOUNT <b>{formatINR(outcome.lienCertificate.loanAmountINR)}</b>
                </span>
                <span>
                  PLEDGED AT <b>{formatTimestamp(outcome.lienCertificate.pledgedAt)}</b>
                </span>
                <span>
                  LIEN CERT HASH <b>{outcome.lienCertificate.lienCertificateHash}</b>
                </span>
              </div>
              <button
                type="button"
                className="inline-link"
                style={{ background: 'none', border: 0, padding: 0 }}
                onClick={() => onInspectLedger(outcome.lienCertificate.receiptNumber)}
              >
                Inspect custody ledger <ArrowRight size={14} />
              </button>
            </div>
          ) : outcome.kind === 'double-pledge' ? (
            <div className="result-content result-error">
              <div className="result-icon">
                <ShieldX size={27} />
              </div>
              <div className="result-title-row">
                <span>VECTOR 2 INTERLOCK</span>
                <Status tone="red">409 CONFLICT</Status>
              </div>
              <h3>Double-pledge blocked</h3>
              <p>{outcome.message}</p>
              <div className="result-code">
                {outcome.code} · {outcome.enforcedBy}
              </div>
              <div className="result-details">
                <span>
                  PRIOR LENDER{' '}
                  <b>{outcome.existingPledge?.lenderName ?? 'Unknown active lender'}</b>
                </span>
                <span>
                  PRIOR LOAN{' '}
                  <b>
                    {outcome.existingPledge
                      ? formatINR(outcome.existingPledge.loanAmountINR)
                      : '—'}
                  </b>
                </span>
                <span>
                  PRIOR PLEDGED AT{' '}
                  <b>{formatTimestamp(outcome.existingPledge?.pledgedAt)}</b>
                </span>
                <span>
                  PRIOR LIEN HASH{' '}
                  <b>{shortHash(outcome.existingPledge?.lienCertificateHash, 16, 10)}</b>
                </span>
              </div>
              <button
                type="button"
                className="inline-link"
                style={{ background: 'none', border: 0, padding: 0 }}
                onClick={() => onInspectLedger(selectedReceipt.receiptNumber)}
              >
                Inspect custody ledger <ArrowRight size={14} />
              </button>

              {renderBriefControl({
                code: outcome.code,
                receiptNumber: selectedReceipt.receiptNumber,
                actorName: roleConfig.lenderName,
                existingPledge: outcome.existingPledge,
              })}
            </div>
          ) : outcome.kind === 'tamper' ? (
            <div className="result-content result-error">
              <div className="result-icon">
                <ShieldAlert size={27} />
              </div>
              <div className="result-title-row">
                <span>VECTOR 1 INTERLOCK</span>
                <Status tone="red">422 UNPROCESSABLE</Status>
              </div>
              <h3>Receipt tampering detected</h3>
              <p>{outcome.message}</p>
              <div className="result-code">{outcome.code}</div>
              <div className="result-details">
                <span>
                  EXPECTED HASH <b>{shortHash(outcome.expectedHash, 16, 10)}</b>
                </span>
                <span>
                  SUBMITTED HASH <b>{shortHash(outcome.computedHash, 16, 10)}</b>
                </span>
              </div>
              {outcome.fieldDiff.length > 0 && (
                <div className="diff-box">
                  <div className="diff-box-title">FIELD DIFF (EXPECTED VS. SUBMITTED)</div>
                  {outcome.fieldDiff.map((d) => (
                    <div className="diff-row" key={d.field}>
                      <span>{d.field}</span>
                      <span className="diff-expected">{String(d.expected)}</span>
                      <span className="diff-submitted">{String(d.submitted)}</span>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="inline-link"
                style={{ background: 'none', border: 0, padding: 0 }}
                onClick={() => onInspectLedger(selectedReceipt.receiptNumber)}
              >
                Inspect custody ledger <ArrowRight size={14} />
              </button>

              {renderBriefControl({
                code: outcome.code,
                receiptNumber: selectedReceipt.receiptNumber,
                actorName: roleConfig.lenderName,
                fieldDiff: outcome.fieldDiff,
              })}
            </div>
          ) : (
            <div className="result-content result-error">
              <div className="result-icon">
                <ShieldX size={27} />
              </div>
              <div className="result-title-row">
                <span>REQUEST FAILED</span>
                <Status tone="red">{outcome.code}</Status>
              </div>
              <h3>Unable to execute pledge</h3>
              <p>{outcome.message}</p>
            </div>
          )}
        </section>
      </div>

      <section className="scenario-bar" aria-label="1-Click Fraud Simulation Bar">
        <div>
          <span className="scenario-icon">
            <Sparkles size={16} />
          </span>
          <div>
            <strong>1-Click Fraud Simulation Bar</strong>
            <p>
              Run step 1, then step 2 to trigger MongoDB E11000, or step 3 for SHA-256 tamper
              rejection
            </p>
          </div>
        </div>
        <div className="scenario-actions">
          <button
            type="button"
            disabled={submitting}
            className={scenario === 'clean' ? 'selected' : ''}
            onClick={() => void runSimulation('clean')}
          >
            <span className="green-dot" /> 1. Clean Pledge (SBI)
          </button>
          <button
            type="button"
            disabled={submitting}
            className={scenario === 'double' ? 'selected' : ''}
            onClick={() => void runSimulation('double')}
          >
            <span className="red-dot" /> 2. Double-Pledge Attack (HDFC)
          </button>
          <button
            type="button"
            disabled={submitting}
            className={scenario === 'tampered' ? 'selected' : ''}
            onClick={() => void runSimulation('tampered')}
          >
            <span className="amber-dot" /> 3. Quantity Tamper (+300 MT)
          </button>
        </div>
      </section>

      <div className="workspace-foot">
        <span>
          <ShieldCheck size={14} /> MONGODB PARTIAL UNIQUE INDEX + CANONICAL SHA-256 ACTIVE
        </span>
        <span>VECTOR 1: 422 TAMPER · VECTOR 2: 409 E11000</span>
      </div>

      {reviewOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReviewOpen(false);
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
          >
            <div className="modal-head">
              <span className="panel-icon">
                <ShieldCheck size={18} />
              </span>
              <button
                type="button"
                aria-label="Close review"
                className="icon-button"
                onClick={() => setReviewOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <span className="micro">PRE-EXECUTION LIEN REVIEW</span>
            <h2 id="review-modal-title">Confirm pledge details</h2>
            <p>
              Submitting to <code>POST /api/receipts/pledge</code> as{' '}
              <strong>{roleConfig.lenderName}</strong>.
            </p>
            <div className="review-list">
              <div>
                <span>Receipt</span>
                <strong>{selectedReceipt.receiptNumber}</strong>
              </div>
              <div>
                <span>Warehouse ID</span>
                <strong>{warehouseId}</strong>
              </div>
              <div>
                <span>Commodity</span>
                <strong>{commodity}</strong>
              </div>
              <div>
                <span>Quantity</span>
                <strong>{quantityMT} MT</strong>
              </div>
              <div>
                <span>Loan amount</span>
                <strong>{formatINR(loanNum)}</strong>
              </div>
              <div>
                <span>SHA-256 Fingerprint</span>
                <Status tone={mismatch ? 'red' : 'green'}>
                  {mismatch ? 'MISMATCH' : 'MATCH'}
                </Status>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setReviewOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button-primary"
                disabled={submitting}
                onClick={() => void executePledgeRequest()}
              >
                {submitting ? 'Executing…' : 'Execute pledge'} <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
