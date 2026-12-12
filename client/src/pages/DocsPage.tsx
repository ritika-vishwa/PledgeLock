import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/shared/BrandLogo';
import { CodeBlock } from '../components/shared/CodeBlock';
import { ThemeToggle } from '../components/shared/ThemeToggle';
import { Button } from '../components/ui/button';
import { cn } from '../lib/design';

interface EndpointDoc {
  id: string;
  method: 'POST' | 'GET';
  path: string;
  title: string;
  auth: string;
  description: string;
  requestBody?: string;
  responseExample: string;
  errors: Array<{ status: number; code: string; desc: string }>;
  curl: string;
}

const ENDPOINTS: EndpointDoc[] = [
  {
    id: 'post-pledges',
    method: 'POST',
    path: '/api/pledges',
    title: 'Create Collateral Pledge Request',
    auth: 'JWT httpOnly cookie · role: lender',
    description:
      'Runs SHA-256 fingerprint + ed25519 signature verification, checks policy LTV ceiling, and inserts a pledge protected by the MongoDB partial unique index over in-flight and active states.',
    requestBody: `{
  "receiptId": "WR-1046",
  "amountINR": 15000000
}`,
    responseExample: `{
  "pledge": {
    "_id": "67a9f3...",
    "receiptNumber": "WR-1046",
    "receiptFingerprint": "9a4c...",
    "status": "requested",
    "ltvPercent": 60,
    "lenderOrgName": "State Bank of India"
  }
}`,
    errors: [
      { status: 409, code: 'DOUBLE_PLEDGE_DETECTED', desc: 'MongoDB E11000 partial unique index blocked competing pledge' },
      { status: 409, code: 'RECEIPT_HASH_MISMATCH', desc: 'Canonical SHA-256 fingerprint or ed25519 signature mismatch' },
      { status: 409, code: 'LTV_POLICY_BREACH', desc: 'Requested loan exceeds maxLtvPercent policy threshold' },
      { status: 403, code: 'FORBIDDEN_ROLE', desc: 'Authenticated user is not a lender' },
    ],
    curl: `curl -X POST https://api.pledgelock.example/api/pledges \\
  -H "Content-Type: application/json" \\
  -b cookies.txt \\
  -d '{"receiptId":"WR-1046","amountINR":15000000}'`,
  },
  {
    id: 'get-timeline',
    method: 'GET',
    path: '/api/receipts/:id/timeline',
    title: 'Fetch Hash-Linked Custody Timeline',
    auth: 'JWT httpOnly cookie · any authenticated role',
    description:
      'Returns the warehouse receipt along with its ordered CustodyEvent blocks (prevHash → hash), pledge history, and any recorded fraud flag events.',
    responseExample: `{
  "receipt": { "receiptNumber": "WR-1042", "status": "pledged" },
  "events": [
    {
      "sequence": 0,
      "eventType": "MINTED",
      "prevHash": "0000000000000000...",
      "hash": "4d9f3c21...",
      "actorName": "Vikram Singh"
    }
  ]
}`,
    errors: [
      { status: 404, code: 'RECEIPT_NOT_FOUND', desc: 'No receipt matches the supplied ID or receiptNumber' },
      { status: 401, code: 'UNAUTHORIZED', desc: 'Missing or expired session cookie' },
    ],
    curl: `curl -b cookies.txt https://api.pledgelock.example/api/receipts/WR-1042/timeline`,
  },
  {
    id: 'get-verify',
    method: 'GET',
    path: '/api/receipts/:id/verify',
    title: 'Cryptographic Receipt & Chain Verification',
    auth: 'JWT httpOnly cookie · any authenticated role',
    description:
      'Recomputes the canonical SHA-256 fingerprint, verifies the warehouse ed25519 signature using SPKI public key, and checks every hash link from genesis.',
    responseExample: `{
  "receiptNumber": "WR-1042",
  "fingerprintValid": true,
  "signatureValid": true,
  "chainVerification": { "valid": true, "checkedCount": 6, "brokenAtSequence": null },
  "headHashMatches": true
}`,
    errors: [
      { status: 404, code: 'RECEIPT_NOT_FOUND', desc: 'Receipt does not exist' },
      { status: 401, code: 'UNAUTHORIZED', desc: 'Authentication required' },
    ],
    curl: `curl -b cookies.txt https://api.pledgelock.example/api/receipts/WR-1042/verify`,
  },
  {
    id: 'get-registry-check',
    method: 'GET',
    path: '/api/registry/check?fingerprint=X',
    title: 'Public Registry Encumbrance Check',
    auth: 'Public (no auth) · Rate limited 10 req/min/IP',
    description:
      'Allows external lenders or auditors to check whether a receipt fingerprint is currently pledged, free to lend against, or tampered—without revealing loan amounts.',
    responseExample: `{
  "status": "PLEDGED",
  "checkedAt": "2026-12-12T06:00:00.000Z",
  "receiptNumber": "WR-1042",
  "lenderOrgName": "State Bank of India",
  "workflowState": "active"
}`,
    errors: [
      { status: 404, code: 'FINGERPRINT_NOT_FOUND', desc: 'No receipt matches the given fingerprint' },
      { status: 429, code: 'RATE_LIMIT_EXCEEDED', desc: 'Exceeded 10 requests per minute per IP' },
    ],
    curl: `curl "https://api.pledgelock.example/api/registry/check?fingerprint=WR-1042"`,
  },
];

export default function DocsPage() {
  const [selectedId, setSelectedId] = useState(ENDPOINTS[0].id);
  const active = ENDPOINTS.find((e) => e.id === selectedId) ?? ENDPOINTS[0];

  return (
    <div className="relative z-10 min-h-screen text-ink">
      <header className="border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-5 lg:px-8">
          <Link to="/" aria-label="PledgeLock home">
            <BrandLogo showSub />
          </Link>
          <div className="flex items-center gap-3 text-xs font-semibold sm:gap-4">
            <Link to="/verify" className="text-dim hover:text-ink">
              Verify
            </Link>
            <ThemeToggle />
            <Link to="/login">
              <Button size="sm">Open Demo</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-[min(1380px,calc(100%-40px))] grid-cols-1 gap-6 py-10 lg:w-[min(1380px,calc(100%-96px))] lg:grid-cols-12">
        <aside aria-label="API endpoints navigation" className="lg:col-span-4">
          <div className="sticky top-8 border border-line bg-surface p-4">
            <div className="mb-3 font-mono text-[9px] uppercase tracking-[0.09em] text-subtle">
              API ENDPOINTS
            </div>
            <div className="space-y-1">
              {ENDPOINTS.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => setSelectedId(ep.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 border px-3 py-2.5 text-left text-xs transition-colors',
                    selectedId === ep.id
                      ? 'border-accent/35 bg-panel text-ink'
                      : 'border-transparent text-dim hover:bg-ink/[0.03] hover:text-ink',
                  )}
                >
                  <span
                    className={cn(
                      'w-10 shrink-0 font-mono text-[10px] font-semibold',
                      ep.method === 'POST' ? 'text-[#d97706] dark:text-[#f59e0b]' : 'text-accent',
                    )}
                  >
                    {ep.method}
                  </span>
                  <span className="truncate font-mono text-[11px]">{ep.path}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <main className="space-y-5 lg:col-span-8">
          <div className="border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={cn(
                  'px-2.5 py-1 font-mono text-[10px] font-semibold',
                  active.method === 'POST'
                    ? 'bg-[#f59e0b]/15 text-[#d97706] dark:text-[#f59e0b]'
                    : 'bg-accent/10 text-accent',
                )}
              >
                {active.method}
              </span>
              <code className="font-mono text-sm text-ink">{active.path}</code>
            </div>

            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
              {active.title}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-dim">{active.description}</p>

            <div className="mt-4 border border-line bg-code px-3 py-2 font-mono text-[10px] text-subtle">
              AUTH: <span className="text-ink">{active.auth}</span>
            </div>
          </div>

          {active.requestBody && (
            <div className="space-y-2">
              <h2 className="font-mono text-[10px] tracking-[0.08em] text-subtle uppercase">
                Request Body
              </h2>
              <CodeBlock language="json" code={active.requestBody} />
            </div>
          )}

          <div className="space-y-2">
            <h2 className="font-mono text-[10px] tracking-[0.08em] text-subtle uppercase">
              Response Schema
            </h2>
            <CodeBlock language="json" code={active.responseExample} />
          </div>

          <div className="space-y-2">
            <h2 className="font-mono text-[10px] tracking-[0.08em] text-subtle uppercase">
              cURL Example
            </h2>
            <CodeBlock language="bash" code={active.curl} />
          </div>

          <div className="border border-line bg-surface p-6">
            <h2 className="mb-4 font-mono text-[10px] tracking-[0.08em] text-subtle uppercase">
              Error Codes
            </h2>
            <div className="space-y-2">
              {active.errors.map((err) => (
                <div
                  key={err.code}
                  className="flex flex-col gap-1 border border-line bg-code p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-[#be123c] dark:text-[#fb7185]">{err.status}</span>
                    <code className="font-mono text-[11px] font-semibold text-ink">
                      {err.code}
                    </code>
                  </div>
                  <span className="text-xs text-dim">{err.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
