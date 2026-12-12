import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  QrCode,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { BrandLogo } from '../components/shared/BrandLogo';
import { CodeBlock } from '../components/shared/CodeBlock';
import { ErrorBanner } from '../components/shared/ErrorBanner';
import { HashDisplay } from '../components/shared/HashDisplay';
import { StatusChip } from '../components/shared/StatusChip';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { api, toApiError } from '../lib/api';
import { formatDateTime } from '../lib/design';
import type { ApiErrorShape } from '../types/api';

type VerifyResult = Awaited<ReturnType<typeof api.checkRegistry>>;

export default function VerifyPortalPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const runCheck = async (target: string) => {
    const clean = target.trim();
    if (!clean) {
      setError({
        code: 'VALIDATION_ERROR',
        message: 'Enter a receipt SHA-256 fingerprint or receipt number.',
      });
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.checkRegistry(clean);
      setResult(data);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runCheck(query);
  };

  const apiSnippet = `GET /api/registry/check?fingerprint=${query.trim() || '<sha256-fingerprint>'}`;

  return (
    <div className="relative z-10 min-h-screen text-ink">
      <header className="border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-5 lg:px-8">
          <Link to="/" aria-label="PledgeLock home">
            <BrandLogo showSub />
          </Link>
          <div className="flex items-center gap-3 text-xs font-semibold sm:gap-4">
            <Link to="/docs" className="text-dim hover:text-ink">
              API Docs
            </Link>
            <ThemeToggle />
            <Link to="/login">
              <Button size="sm">Open Demo</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-14">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            PUBLIC REGISTRY CHECK · NO LOGIN REQUIRED
          </div>
          <h1 className="text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
            Verify a Warehouse Receipt<span className="text-accent">.</span>
          </h1>
          <p className="mt-2.5 text-xs leading-relaxed text-dim">
            Check whether an e-NWR fingerprint is encumbered, free to pledge, or tampered. Rate
            limited to 10 requests/minute per IP.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <QrCode className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-subtle" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter a receipt fingerprint or scan a QR code"
                className="pl-9 font-mono text-xs"
                aria-label="Receipt fingerprint"
              />
            </div>
            <Button type="submit" size="md" className="h-[42px]" disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? 'Checking…' : 'Check Registry'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-subtle">
            <span>QUICK LOOKUPS:</span>
            {['WR-1042', 'WR-1045', 'WR-1046'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  void runCheck(sample);
                }}
                className="border border-line-strong bg-panel px-2.5 py-1 font-mono text-[10px] text-ink hover:border-accent"
              >
                {sample}
              </button>
            ))}
          </div>
        </form>

        <div className="mt-6">
          <CodeBlock language="http" code={apiSnippet} />
        </div>

        {error && (
          <div className="mt-6">
            <ErrorBanner error={error} onDismiss={() => setError(null)} />
          </div>
        )}

        {result && (
          <Card
            className={`mt-6 ${
              result.status === 'NOT_PLEDGED'
                ? 'border-accent/35 bg-accent/[0.06]'
                : result.status === 'PLEDGED'
                  ? 'border-[#f59e0b]/40 bg-[#f59e0b]/[0.06]'
                  : 'border-[#f43f5e]/40 bg-[#f43f5e]/[0.06]'
            }`}
          >
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {result.status === 'NOT_PLEDGED' ? (
                    <CheckCircle2 className="h-5 w-5 text-accent" />
                  ) : result.status === 'PLEDGED' ? (
                    <Clock className="h-5 w-5 text-[#f59e0b]" />
                  ) : (
                    <ShieldAlert className="h-5 w-5 text-[#f43f5e]" />
                  )}
                  <h2 className="text-base font-semibold text-ink">
                    {result.status === 'NOT_PLEDGED'
                      ? 'This fingerprint is not currently pledged. Safe to lend against.'
                      : result.status === 'PLEDGED'
                        ? 'This fingerprint is currently pledged.'
                        : "This receipt's fingerprint does not match its canonical bytes. Do not lend."}
                  </h2>
                </div>
                <StatusChip status={result.status} />
              </div>

              {result.status === 'NOT_PLEDGED' && (
                <div className="space-y-2 text-xs text-dim">
                  <div>
                    Receipt: <strong className="font-mono text-ink">{result.receiptNumber}</strong> ({result.commodity})
                  </div>
                  <div className="font-mono text-[10px]">
                    checked at {formatDateTime(result.checkedAt)}
                  </div>
                </div>
              )}

              {result.status === 'PLEDGED' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 border border-line bg-code p-4 sm:grid-cols-3">
                    <div>
                      <div className="font-mono text-[9px] text-subtle uppercase">
                        Holding Lender
                      </div>
                      <div className="mt-1 text-xs font-semibold text-ink">
                        {result.lenderOrgName}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[9px] text-subtle uppercase">
                        Pledge Date
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-ink">
                        {formatDateTime(result.pledgedAt)}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[9px] text-subtle uppercase">
                        Workflow State
                      </div>
                      <div className="mt-1">
                        <StatusChip status={result.workflowState ?? 'active'} />
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-dim">
                    Contact the lender directly for release terms. Loan amounts are hidden on the
                    public verification endpoint.
                  </p>
                </div>
              )}

              {result.status === 'TAMPERED' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                      Expected Fingerprint
                    </div>
                    <HashDisplay hash={result.expectedFingerprint ?? ''} />
                  </div>
                  <div>
                    <div className="mb-1 font-mono text-[9px] text-subtle uppercase">
                      Actual Fingerprint
                    </div>
                    <HashDisplay hash={result.actualFingerprint ?? ''} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
