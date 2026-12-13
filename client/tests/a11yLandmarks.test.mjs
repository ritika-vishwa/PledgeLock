import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');

test('AppLayout Row 2 sub-nav encloses status indicator (ENGINE ONLINE / TAB) inside the <nav> landmark', () => {
  const src = fs.readFileSync(
    path.join(clientRoot, 'src/components/shared/AppLayout.tsx'),
    'utf8',
  );

  // Extract the Row 2 Sub-Navigation block up to Mobile Drawer
  const start = src.indexOf('{/* Row 2: Numbered Sub-Navigation Bar */}');
  const end = src.indexOf('{/* Mobile Drawer */}');
  assert.ok(start !== -1 && end !== -1 && end > start, 'Row 2 Sub-Navigation block must exist');

  const row2Block = src.slice(start, end);
  const navOpen = row2Block.indexOf('<nav');
  const navClose = row2Block.lastIndexOf('</nav>');
  const engineIdx = row2Block.indexOf('ENGINE ONLINE');

  assert.ok(navOpen !== -1 && navClose !== -1, 'Row 2 must render a <nav> landmark');
  assert.ok(engineIdx !== -1, 'Row 2 must contain ENGINE ONLINE indicator');
  assert.ok(
    engineIdx > navOpen && engineIdx < navClose,
    'ENGINE ONLINE and TAB navigation hint must sit inside the <nav> landmark, not outside it',
  );
});

test('AppLayout mobile drawer renders inside an ARIA landmark when expanded', () => {
  const src = fs.readFileSync(
    path.join(clientRoot, 'src/components/shared/AppLayout.tsx'),
    'utf8',
  );

  const start = src.indexOf('{/* Mobile Drawer */}');
  const end = src.indexOf('<main');
  assert.ok(start !== -1 && end !== -1 && end > start, 'Mobile Drawer block must exist');

  const drawerBlock = src.slice(start, end);
  assert.match(
    drawerBlock,
    /<(nav|aside)\b[^>]*aria-label=|role="region"[^>]*aria-label=/,
    'Expanded mobile drawer must be wrapped in a labeled landmark',
  );
});

test('PageLoader renders inside a labeled region landmark when visible outside <main>', () => {
  const src = fs.readFileSync(
    path.join(clientRoot, 'src/components/shared/PageLoader.tsx'),
    'utf8',
  );

  assert.match(
    src,
    /role="region"[^>]*aria-label=/,
    'PageLoader overlay sits outside <main> and must expose role="region" with aria-label',
  );
  assert.match(
    src,
    /role="status"/,
    'PageLoader must preserve role="status" for screen reader announcements',
  );
});
