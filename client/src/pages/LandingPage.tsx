import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  Check,
  Database,
  Fingerprint,
  GitCommitHorizontal,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SectionLabel, Status } from '../components/TopBar';
import { computeGenesisHashClient } from '../utils/browserHash';
import { shortHash } from '../utils/format';
import type { WarehouseReceipt } from '../types/pledge';

interface LandingPageProps {
  sampleReceipt?: WarehouseReceipt;
  onNavigate: (to: string) => void;
}

const PREVIEW_FALLBACK = {
  receiptNumber: 'WR-2026-8841',
  warehouseId: 'WH-JSR-04',
  commodity: 'Grade-A Basmati Rice',
  quantityMT: 500,
};

export default function LandingPage({ sampleReceipt, onNavigate }: LandingPageProps) {
  const base = sampleReceipt
    ? {
        receiptNumber: sampleReceipt.receiptNumber,
        warehouseId: sampleReceipt.warehouseId,
        commodity: sampleReceipt.commodity,
        quantityMT: sampleReceipt.quantityMT,
      }
    : PREVIEW_FALLBACK;

  const [tamperedPreview, setTamperedPreview] = useState(false);
  const [genesisHash, setGenesisHash] = useState(sampleReceipt?.genesisHash ?? '');
  const [liveHash, setLiveHash] = useState('');

  useEffect(() => {
    let active = true;
    const liveInput = tamperedPreview
      ? { ...base, quantityMT: base.quantityMT + 300 }
      : base;

    Promise.all([
      sampleReceipt?.genesisHash
        ? Promise.resolve(sampleReceipt.genesisHash)
        : computeGenesisHashClient(base),
      computeGenesisHashClient(liveInput),
    ]).then(([g, l]) => {
      if (active) {
        setGenesisHash(g);
        setLiveHash(l);
      }
    });

    return () => {
      active = false;
    };
  }, [
    base.receiptNumber,
    base.warehouseId,
    base.commodity,
    base.quantityMT,
    sampleReceipt?.genesisHash,
    tamperedPreview,
  ]);

  const mismatch = Boolean(genesisHash && liveHash && genesisHash !== liveHash);

  return (
    <main>
      <section className="hero wrap">
        <div className="hero-copy">
          <div className="launch-label">
            <span className="green-dot" /> THE COLLATERAL INTEGRITY LAYER
            <span className="launch-divider" /> MONGODB + SHA-256
          </div>

          <h1>
            Collateral moves fast.
            <br />
            <span>Fraud shouldn&apos;t.</span>
          </h1>

          <p>
            Real-time double-pledge and tamper detection for warehouse receipts — enforced by a
            MongoDB unique index, not paperwork. PledgeLock blocks competing pledges via a partial
            unique index and rejects altered receipts via canonical SHA-256 fingerprinting.
          </p>

          <div className="hero-actions">
            <a
              className="button-primary"
              href="/terminal"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terminal');
              }}
            >
              Launch Terminal <ArrowRight size={16} />
            </a>
            <a
              className="button-secondary"
              href="/ledger"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/ledger');
              }}
            >
              Explore the ledger <ArrowUpRight size={15} />
            </a>
          </div>

          <div className="hero-note">
            <ShieldCheck size={15} />
            <span>
              ONE RECEIPT. ONE ACTIVE LIEN. HASH-LINKED CUSTODY CHAIN INCLUDED.
            </span>
          </div>
        </div>

        <div className="hero-visual" aria-label="Live cryptographic verification preview">
          <div className="visual-top">
            <span>
              <span className={mismatch ? 'red-dot' : 'green-dot'} /> LIVE HASH-DIFF PREVIEW
            </span>
            <button
              type="button"
              onClick={() => setTamperedPreview((v) => !v)}
              style={{
                border: '1px solid #343438',
                background: '#18181b',
                color: mismatch ? '#fbbf24' : '#c1c1c6',
                padding: '3px 8px',
                fontSize: '8px',
                fontFamily: 'var(--font-jetbrains), monospace',
              }}
            >
              {tamperedPreview ? 'RESTORE 500 MT' : 'TEST +300 MT TAMPER'}
            </button>
          </div>

          <div className="visual-content">
            <div className="visual-heading">
              <div>
                <span className="micro">CANONICAL SHA-256 FINGERPRINT</span>
                <h3>Integrity at a glance.</h3>
              </div>
              <div className="finger-icon">
                <Fingerprint size={25} />
              </div>
            </div>

            <div className="receipt-box">
              <div className="box-top">
                <span>e-NWR RECEIPT · {base.warehouseId}</span>
                <Status tone={mismatch ? 'red' : 'green'}>
                  {mismatch ? 'TAMPERED' : 'VERIFIED'}
                </Status>
              </div>
              <div className="receipt-id">
                {base.receiptNumber} <span>↗</span>
              </div>
              <div className="receipt-meta">
                <span>
                  COMMODITY <b>{base.commodity}</b>
                </span>
                <span>
                  QUANTITY{' '}
                  <b className={mismatch ? 'red-text' : ''}>
                    {tamperedPreview ? `${base.quantityMT + 300} MT` : `${base.quantityMT} MT`}
                  </b>
                </span>
              </div>
            </div>

            <div className="hash-list">
              <div>
                <span>GENESIS HASH</span>
                <code>{shortHash(genesisHash, 14, 8)}</code>
                <Check size={14} />
              </div>
              <div>
                <span>LIVE HASH</span>
                <code className={mismatch ? 'red-text' : ''}>
                  {shortHash(liveHash, 14, 8)}
                </code>
                {mismatch ? (
                  <ShieldAlert size={14} style={{ color: 'var(--red)' }} />
                ) : (
                  <Check size={14} />
                )}
              </div>
            </div>

            <div className={mismatch ? 'integrity-result mismatch' : 'integrity-result'}>
              <span>
                {mismatch ? <ShieldAlert size={16} /> : <ShieldCheck size={16} />}
                {mismatch ? '422 INTEGRITY_HASH_MISMATCH' : 'FINGERPRINT MATCH'}
              </span>
              <span>
                {mismatch ? 'PLEDGE BLOCKED' : 'INTEGRITY INTACT'} <ArrowRight size={13} />
              </span>
            </div>
          </div>

          <div className="visual-bottom">
            <span>● &nbsp; WEB CRYPTO API / NODE CRYPTO PARITY</span>
            <span>SHA-256 / 256-BIT</span>
          </div>
          <div className="visual-corner one" />
          <div className="visual-corner two" />
        </div>

        <div className="hero-index">
          [ 01 — 03 ] <span>THREE DETERMINISTIC GUARANTEES</span>
          <ArrowDown size={14} />
        </div>
      </section>

      <section className="trust-band">
        <div className="wrap trust-inner">
          <span className="trust-intro">
            ENFORCED BY CODE, <strong>NOT PAPERWORK</strong>
          </span>
          <span>
            <Database size={17} /> Partial Unique Index (E11000)
          </span>
          <span>
            <LockKeyhole size={17} /> Canonical SHA-256 Digest
          </span>
          <span>
            <GitCommitHorizontal size={17} /> Hash-Linked Custody Chain
          </span>
          <span>
            <Blocks size={17} /> Atomic Lien Release
          </span>
        </div>
      </section>

      <section className="capabilities wrap">
        <div className="section-heading">
          <div>
            <SectionLabel>THE PLEDGELOCK ARCHITECTURE</SectionLabel>
            <h2>
              Confidence, built into
              <br />
              every transaction<span className="green-text">.</span>
            </h2>
          </div>
          <p>
            Two deterministic fraud gates plus an immutable custody ledger protect commodity
            lenders from double-pledging and receipt alteration.
          </p>
        </div>

        <div className="cap-grid">
          <article>
            <div className="cap-top">
              <span className="cap-icon">
                <Blocks size={21} />
              </span>
              <span>01 / PARTIAL UNIQUE INDEX</span>
            </div>
            <h3>MongoDB E11000 Interlock</h3>
            <p>
              A partial unique index on active pledges guarantees at the MongoDB engine level that
              a receipt can hold only one ACTIVE lien while preserving RELEASED history.
            </p>
            <div className="cap-bottom">
              <span>ONE RECEIPT. ONE ACTIVE LIEN.</span>
              <ArrowUpRight size={16} />
            </div>
          </article>

          <article>
            <div className="cap-top">
              <span className="cap-icon">
                <Fingerprint size={21} />
              </span>
              <span>02 / SHA-256 FINGERPRINTING</span>
            </div>
            <h3>Canonical Receipt Digest</h3>
            <p>
              Deterministic SHA-256 hashing over receiptNumber, warehouseId, commodity, and
              quantityMT blocks any tampered pledge with 422 INTEGRITY_HASH_MISMATCH.
            </p>
            <div className="cap-bottom">
              <span>VERIFY AT ISSUANCE &amp; PLEDGE</span>
              <ArrowUpRight size={16} />
            </div>
          </article>

          <article>
            <div className="cap-top">
              <span className="cap-icon">
                <GitCommitHorizontal size={21} />
              </span>
              <span>03 / CUSTODY CHAIN</span>
            </div>
            <h3>Hash-Linked Audit Trail</h3>
            <p>
              Every mint, approval, blocked double-pledge, tamper alert, and release is linked via
              previousHash → eventHash for instant cryptographic verification.
            </p>
            <div className="cap-bottom">
              <span>VERIFY FULL CHAIN</span>
              <ArrowUpRight size={16} />
            </div>
          </article>
        </div>
      </section>

      <section className="bottom-cta wrap">
        <div>
          <div className="eyebrow">
            <Sparkles size={13} /> READY FOR LIVE VERIFICATION
          </div>
          <h2>See deterministic fraud blocking in action.</h2>
          <p>
            Run the 1-click SBI clean pledge, HDFC double-pledge attack, and +300 MT tamper test.
          </p>
        </div>
        <a
          className="button-primary"
          href="/terminal"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/terminal');
          }}
        >
          Launch Terminal <ArrowRight size={16} />
        </a>
      </section>

      <div className="demo-disclaimer wrap">
        HackOdisha 6.0 · React + Node.js ESM + Express + MongoDB Partial Unique Index + SHA-256.
      </div>
    </main>
  );
}
