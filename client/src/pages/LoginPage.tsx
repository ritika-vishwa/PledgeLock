import { useEffect, useState, type FormEvent } from 'react';
import { Check, Fingerprint, LockKeyhole, LogIn, ShieldCheck } from 'lucide-react';
import { errorCode, errorMessage, login } from '../api/client';
import { Status } from '../components/TopBar';
import { computeGenesisHashClient } from '../utils/browserHash';
import { shortHash } from '../utils/format';
import type { Session } from '../utils/auth';
import '../login.css';

interface LoginPageProps {
  onLoggedIn: (session: Session) => void;
  notice?: string | null;
}

const PREVIEW = {
  receiptNumber: 'WR-2026-8841',
  warehouseId: 'WH-JSR-04',
  commodity: 'Grade-A Basmati Rice',
  quantityMT: 500,
};

// Seeded by `npm run seed:users` on the server.
const DEMO_PASSWORD = 'pledgelock123';
const DEMO_ACCOUNTS = [
  { label: 'Lender A: SBI', email: 'sbi@pledgelock.demo' },
  { label: 'Lender B: HDFC', email: 'hdfc@pledgelock.demo' },
  { label: 'Regulator Auditor', email: 'auditor@pledgelock.demo' },
];
const SHOW_DEMO_ACCOUNTS = import.meta.env.VITE_HIDE_DEMO_ACCOUNTS !== 'true';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage({ onLoggedIn, notice }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [fingerprint, setFingerprint] = useState('');

  useEffect(() => {
    let active = true;
    computeGenesisHashClient(PREVIEW).then((h) => {
      if (active) setFingerprint(h);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError({ code: 'VALIDATION_FAILED', message: 'Enter both your email and password.' });
      return;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setError({ code: 'VALIDATION_FAILED', message: 'Enter a valid email address.' });
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const session = await login(cleanEmail, password);
      onLoggedIn(session);
    } catch (err) {
      setError({ code: errorCode(err), message: errorMessage(err) });
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
  }

  return (
    <main className="login-page">
      <aside className="login-aside" aria-label="About PledgeLock">
        <div className="brand">
          <span className="brand-mark">
            <ShieldCheck size={18} />
          </span>
          <span>
            PLEDGE<span className="brand-light">LOCK</span>
          </span>
          <span className="brand-divider" />
          <span className="brand-sub">
            INSTITUTIONAL
            <br />
            CONSOLE
          </span>
        </div>

        <div className="login-pitch">
          <div className="launch-label">
            <span className="green-dot" /> THE COLLATERAL INTEGRITY LAYER
          </div>
          <h1>
            One receipt.
            <br />
            <span>One active lien.</span>
          </h1>
          <p>
            Sign in to pledge, release and audit warehouse receipts. A second pledge on the same
            receipt is refused by the database, not by a business rule.
          </p>
        </div>

        <div className="login-preview">
          <div className="receipt-box">
            <div className="box-top">
              <span>e-NWR RECEIPT · {PREVIEW.warehouseId}</span>
              <Status tone="green">VERIFIED</Status>
            </div>
            <div className="receipt-id">
              {PREVIEW.receiptNumber} <Fingerprint size={18} style={{ color: 'var(--primary)' }} />
            </div>
            <div className="receipt-meta">
              <span>
                COMMODITY <b>{PREVIEW.commodity}</b>
              </span>
              <span>
                QUANTITY <b>{PREVIEW.quantityMT} MT</b>
              </span>
            </div>
          </div>
          <div className="hash-list">
            <div>
              <span>SHA-256 FINGERPRINT</span>
              <code>{shortHash(fingerprint, 14, 8)}</code>
              <Check size={14} />
            </div>
          </div>
        </div>
      </aside>

      <section className="login-main">
        <div className="brand login-mobile-brand">
          <span className="brand-mark">
            <ShieldCheck size={18} />
          </span>
          <span>
            PLEDGE<span className="brand-light">LOCK</span>
          </span>
        </div>

        <div className="panel login-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-icon">
                <LockKeyhole size={17} />
              </span>
              <div>
                <h2>Sign in</h2>
                <p>Use the account issued to your organisation.</p>
              </div>
            </div>
          </div>

          <form className="form-body" onSubmit={handleSubmit} noValidate>
            {notice && (
              <div className="login-notice" role="status">
                {notice}
              </div>
            )}

            {error && (
              <div role="alert" className="alert-banner">
                <code>{error.code}</code>
                <span>{error.message}</span>
              </div>
            )}

            <label className="field-label">
              EMAIL
              <input
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                placeholder="name@organisation.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="field-label">
              PASSWORD
              <div className="input-suffix">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                >
                  {showPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
            </label>

            <button type="submit" className="button-primary execute" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
              <LogIn size={15} />
            </button>
          </form>
        </div>

        {SHOW_DEMO_ACCOUNTS && (
          <div className="demo-accounts">
            <span>DEMO ACCOUNTS · CLICK TO FILL</span>
            <div>
              {DEMO_ACCOUNTS.map((acc) => (
                <button key={acc.email} type="button" onClick={() => fillDemo(acc.email)}>
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}