import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(clientRoot, '..');

test('1. Incident brief backend raises max_tokens, formats IST timestamps, and emits structured JSON', () => {
  const serverRoute = fs.readFileSync(
    path.join(repoRoot, 'server/src/routes/pledgeRoutes.ts'),
    'utf8',
  );
  const maxTokensMatch = serverRoute.match(/max_tokens:\s*(\d+)/);
  assert.ok(maxTokensMatch, 'max_tokens must be configured on Featherless completion');
  assert.ok(
    Number(maxTokensMatch[1]) >= 600,
    `Expected max_tokens >= 600 to prevent truncation, got ${maxTokensMatch[1]}`,
  );
  assert.match(serverRoute, /timeZone:\s*'Asia\/Kolkata'/);
  assert.match(serverRoute, /structured:/);
});

test('1b. IncidentBriefPanel parses markdown tokens into JSX and renders key-value card', () => {
  const panelSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/shared/IncidentBriefPanel.tsx'),
    'utf8',
  );
  assert.match(panelSrc, /Incident Code/);
  assert.match(panelSrc, /Receipt ID/);
  assert.match(panelSrc, /Timestamp/);
  assert.match(panelSrc, /Expected Fingerprint/);
  assert.match(panelSrc, /Submitted Fingerprint/);
  assert.match(panelSrc, /renderFormattedInline/);

  const errorBannerSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/shared/ErrorBanner.tsx'),
    'utf8',
  );
  assert.match(errorBannerSrc, /<IncidentBriefPanel/);
});

test('2. AmbientBackground hides centered 3D padlock watermark in authenticated workspace routes', () => {
  const bgSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/shared/AmbientBackground.tsx'),
    'utf8',
  );
  assert.match(bgSrc, /useLocation/);
  assert.match(bgSrc, /AUTH_WORKSPACE_RE/);
  assert.match(bgSrc, /!isAuthenticatedWorkspace/);
  assert.match(bgSrc, /opacity-\[0\.04\]|opacity-\[0\.045\]/);
});

test('3 & 4. AuditorConsole renders center flag count, legend, tooltip, and clarified active verification copy', () => {
  const auditorSrc = fs.readFileSync(
    path.join(clientRoot, 'src/pages/AuditorConsolePage.tsx'),
    'utf8',
  );
  assert.match(auditorSrc, /Double-Pledge Attempt/);
  assert.match(auditorSrc, /Receipt Hash Mismatch/);
  assert.match(auditorSrc, /totalChartFlags/);
  assert.match(auditorSrc, />\s*FLAGS\s*</);
  assert.match(auditorSrc, /aria-label="Flag category breakdown"/);
  assert.match(auditorSrc, /All \$\{health\.verifiedCount\} active receipts verified/);
  assert.match(auditorSrc, /fraud attempts? blocked and logged|fraud \$\{totalBlockedFlags === 1 \? 'attempt' : 'attempts'\} blocked and logged/);
});
