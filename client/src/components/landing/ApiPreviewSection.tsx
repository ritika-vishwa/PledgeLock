import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, Terminal } from 'lucide-react';
import { useTheme } from '../../lib/theme';
import { ScrollReveal, ScrollScaleFrame } from './ScrollReveal';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type RequestLang = 'curl' | 'node' | 'python';
type ResponseMode = '201' | '409';

const REQUEST_SNIPPETS: Record<RequestLang, { label: string; code: string }> = {
  curl: {
    label: 'cURL',
    code: `curl -X POST https://api.pledgelock.io/api/v1/pledges/lock \\
  -H "Authorization: Bearer $PL_API_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "receiptId": "WR-1042",
    "lenderId": "LEND-SBI-401",
    "sha256Digest": "9f86d081884c7d659a2feaa0c55ad015"
  }'`,
  },
  node: {
    label: 'Node.js',
    code: `const res = await fetch("https://api.pledgelock.io/api/v1/pledges/lock", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.PL_API_TOKEN}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    receiptId: "WR-1042",
    lenderId: "LEND-SBI-401",
    sha256Digest: "9f86d081884c7d659a2feaa0c55ad015",
  }),
});`,
  },
  python: {
    label: 'Python',
    code: `import os, requests

res = requests.post(
    "https://api.pledgelock.io/api/v1/pledges/lock",
    headers={"Authorization": f"Bearer {os.environ['PL_API_TOKEN']}"},
    json={
        "receiptId": "WR-1042",
        "lenderId": "LEND-SBI-401",
        "sha256Digest": "9f86d081884c7d659a2feaa0c55ad015",
    },
)`,
  },
};

const RESPONSE_201 = `{
  "status": "LOCKED",
  "lockId": "PLK-LOCK-98410",
  "receiptId": "WR-1042",
  "lenderId": "LEND-SBI-401",
  "custodyBlock": {
    "sequence": 4,
    "eventType": "PLEDGE_ACTIVATED",
    "blockHash": "7c2f910a...4e19b30c"
  },
  "latencyMs": 22
}`;

const RESPONSE_409 = `{
  "statusCode": 409,
  "error": "E11000_ACTIVE_LIEN_EXISTS",
  "message": "Duplicate active pledge blocked by MongoDB partial unique index.",
  "receiptId": "WR-1042",
  "existingLender": "State Bank of India (LEND-SBI-401)",
  "blockedAt": "2026-12-12T13:45:12.408Z"
}`;

export function ApiPreviewSection() {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [lang, setLang] = useState<RequestLang>('curl');
  const [responseMode, setResponseMode] = useState<ResponseMode>('201');
  const [copied, setCopied] = useState(false);
  const reducedMotion = useReducedMotion();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(REQUEST_SNIPPETS[lang].code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  return (
    <section
      id="api-preview"
      aria-label="Developer API Integration Preview"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <ScrollReveal>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              DEVELOPER EXPERIENCE
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Five lines. <span className="text-accent">To integrate.</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-[1.7] text-dim">
            Drop atomic lien checks straight into loan origination systems—receive synchronous lock or
            409 conflict telemetry.
          </p>
        </div>
      </ScrollReveal>

      <ScrollScaleFrame>
      {/* 2-Column Split Terminal */}
      <div className="grid grid-cols-1 divide-y divide-line border border-line bg-code text-ink lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Left Column: Request */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-4 py-3">
            <div className="flex items-center gap-1.5">
              <Terminal className="mr-1.5 h-3.5 w-3.5 text-accent" />
              {(Object.keys(REQUEST_SNIPPETS) as RequestLang[]).map((key) => {
                const active = key === lang;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLang(key)}
                    className={`border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      active
                        ? 'border-accent/50 bg-accent/10 text-accent'
                        : 'border-line bg-surface text-dim hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {REQUEST_SNIPPETS[key].label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                copied
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-line bg-surface text-dim hover:border-line-strong hover:text-ink'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  COPIED ✓
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  COPY
                </>
              )}
            </button>
          </div>

          <div className="border-b border-line bg-surface/60 px-4 py-2 font-mono text-[10px] text-dim">
            <span className="font-semibold text-accent">POST</span> /api/v1/pledges/lock
          </div>

          <div className="flex-1 overflow-x-auto p-5">
            <AnimatePresence mode="wait">
              <motion.pre
                key={lang}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: ARCH_EASE }}
                className="font-mono text-xs leading-6 text-ink"
              >
                <code>{REQUEST_SNIPPETS[lang].code}</code>
              </motion.pre>
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Live Response Toggle */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-4 py-3">
            <span className="font-mono text-[10px] tracking-[0.08em] text-subtle">
              LIVE RESPONSE
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setResponseMode('201')}
                className={`border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  responseMode === '201'
                    ? 'border-accent/60 bg-accent/15 text-accent'
                    : 'border-line bg-surface text-dim hover:border-line-strong hover:text-ink'
                }`}
              >
                201 CREATED (LOCKED)
              </button>
              <button
                type="button"
                onClick={() => setResponseMode('409')}
                className={`border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  responseMode === '409'
                    ? isLight
                      ? 'border-rose-400 bg-rose-50 text-rose-700'
                      : 'border-rose-500/60 bg-rose-500/15 text-rose-400'
                    : 'border-line bg-surface text-dim hover:border-line-strong hover:text-ink'
                }`}
              >
                409 CONFLICT (BLOCKED)
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-line bg-surface/60 px-4 py-2 font-mono text-[10px]">
            <span
              className={
                responseMode === '201'
                  ? 'font-semibold text-accent'
                  : isLight
                    ? 'font-semibold text-rose-700'
                    : 'text-rose-400'
              }
            >
              {responseMode === '201'
                ? 'HTTP/1.1 201 Created · Commit Confirmed'
                : 'HTTP/1.1 409 Conflict · Index Interlock Triggered'}
            </span>
            <span className="text-subtle">application/json</span>
          </div>

          <div className="flex-1 overflow-x-auto p-5">
            <AnimatePresence mode="wait">
              <motion.pre
                key={responseMode}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: ARCH_EASE }}
                className={`font-mono text-xs leading-6 ${
                  responseMode === '201'
                    ? 'text-accent'
                    : isLight
                      ? 'text-rose-700'
                      : 'text-rose-300'
                }`}
              >
                <code>{responseMode === '201' ? RESPONSE_201 : RESPONSE_409}</code>
              </motion.pre>
            </AnimatePresence>
          </div>
        </div>
      </div>
      </ScrollScaleFrame>
    </section>
  );
}
