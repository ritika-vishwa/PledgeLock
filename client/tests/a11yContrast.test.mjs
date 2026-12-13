import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function blendOver(fgRgb, alpha, bgRgb) {
  return fgRgb.map((ch, idx) => ch * alpha + bgRgb[idx] * (1 - alpha));
}

function relativeLuminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(fgHex, alpha, bgHex) {
  const bg = hexToRgb(bgHex);
  const fg = blendOver(hexToRgb(fgHex), alpha, bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('Issue 1: ScrollScaleFrame keeps opacity at 1 so off-fold showcase text passes WCAG AA 4.5:1', () => {
  const scrollRevealSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/landing/ScrollReveal.tsx'),
    'utf8',
  );
  // Ensure ScrollScaleFrame does not fade text down with a sub-1.0 opacity transform
  const scaleSection = scrollRevealSrc.slice(scrollRevealSrc.indexOf('export function ScrollScaleFrame'));
  const opacityMatch = scaleSection.match(/opacity\s*=\s*useTransform\(\s*scrollYProgress\s*,\s*\[[^\]]+\]\s*,\s*\[\s*([\d.]+)/);
  const minOpacity = opacityMatch ? Number(opacityMatch[1]) : 1;

  // Check worst-case muted subtle token (#94949e on #111113 dark surface)
  const ratio = contrastRatio('#94949e', minOpacity, '#111113');
  assert.ok(
    ratio >= 4.5,
    `Expected ScrollScaleFrame contrast >= 4.5:1 (minOpacity=${minOpacity}), got ${ratio.toFixed(2)}:1`,
  );
});

test('Issue 1: ScrollLitHeadline starting word opacity passes WCAG AA 4.5:1 in dark & light modes', () => {
  const headlineSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/landing/ScrollLitHeadline.tsx'),
    'utf8',
  );
  const match = headlineSrc.match(/useTransform\(\s*progress\s*,\s*\[[^\]]+\]\s*,\s*\[\s*([\d.]+)/);
  assert.ok(match, 'Expected ScrollWord opacity useTransform range');
  const startOpacity = Number(match[1]);

  const darkRatio = contrastRatio('#fafafa', startOpacity, '#111113');
  const lightRatio = contrastRatio('#09090b', startOpacity, '#ffffff');
  assert.ok(
    darkRatio >= 4.5 && lightRatio >= 4.5,
    `Expected ScrollLitHeadline start contrast >= 4.5:1 (startOpacity=${startOpacity}), got dark=${darkRatio.toFixed(2)}, light=${lightRatio.toFixed(2)}`,
  );
});

test('Issue 1: MotionShowcaseSection inactive step cards avoid sub-AA opacity-50 dimming', () => {
  const showcaseSrc = fs.readFileSync(
    path.join(clientRoot, 'src/components/landing/MotionShowcaseSection.tsx'),
    'utf8',
  );
  const stepSection = showcaseSrc.slice(showcaseSrc.indexOf('WORKFLOW_STEPS.map'));
  const hasLowOpacityClass = /\bopacity-(?:10|20|25|30|40|50|60)\b/.test(stepSection);
  assert.equal(
    hasLowOpacityClass,
    false,
    'MotionShowcaseSection should not apply low opacity utility classes that drop text contrast below 4.5:1',
  );
});
