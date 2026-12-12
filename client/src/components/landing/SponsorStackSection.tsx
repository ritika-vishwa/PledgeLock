import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  BarChart3,
  Database,
  ImagePlus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SponsorCardItem {
  num: string;
  tag: string;
  name: string;
  role: string;
  badge: string;
  ctaLabel: string;
  to: string;
  icon: typeof Database;
}

export function SponsorStackSection({ demoTarget }: { demoTarget: string }) {
  const reducedMotion = useReducedMotion();

  const sponsors: readonly SponsorCardItem[] = [
    {
      num: '01',
      tag: 'DATABASE INTERLOCK',
      name: 'MongoDB Atlas',
      role: 'Enforces single-lien collateral integrity atomically via partial unique index E11000 on in-flight and active pledges.',
      badge: 'E11000 PARTIAL INDEX',
      ctaLabel: 'Test live index',
      to: demoTarget,
      icon: Database,
    },
    {
      num: '02',
      tag: 'AI COMPLIANCE',
      name: 'Featherless AI',
      role: 'Runs serverless Qwen2.5-7B-Instruct inference to generate statutory 4-bullet WDRA incident briefs on blocked fraud events.',
      badge: 'QWEN2.5-7B INFERENCE',
      ctaLabel: 'Open Audit Briefs',
      to: demoTarget,
      icon: Sparkles,
    },
    {
      num: '03',
      tag: 'SYNTHETIC DATASET',
      name: 'Adaption AI',
      role: 'Generated our 36-receipt pan-India agri-warehouse fraud suite (WR-2026-0001 to 0036) and distribution benchmarks.',
      badge: '36 INDIAN e-NWRs',
      ctaLabel: 'Inspect Registry',
      to: '/verify',
      icon: BarChart3,
    },
    {
      num: '04',
      tag: 'DEPLOYMENT AUDIT',
      name: 'ArgosX',
      role: 'Verified production deployment security headers, WCAG AA color contrast, semantic landmarks, and accessibility compliance.',
      badge: 'PRODUCTION SCAN',
      ctaLabel: 'Read API Spec',
      to: '/docs',
      icon: ShieldCheck,
    },
  ];

  return (
    <section
      id="sponsors"
      aria-label="Sponsors and Infrastructure Integrations"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
            <span className="h-px w-4 bg-accent" />
            POWERED BY · 4 INTEGRATED SPONSORS
          </div>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
            Production stack. <span className="text-accent">Built across four platforms.</span>
          </h2>
        </div>
        <p className="max-w-xs text-xs leading-[1.7] text-dim">
          Every sponsor powers a concrete layer—atomic storage locking, AI compliance reporting,
          pan-India synthetic fraud benchmarks, and live deployment verification.
        </p>
      </div>

      {/* 4-Column Unified Sponsor Grid */}
      <div className="grid grid-cols-1 divide-y divide-line border border-line bg-surface md:grid-cols-2 md:divide-y-0 xl:grid-cols-4 xl:divide-x">
        {sponsors.map((item, idx) => {
          const Icon = item.icon;
          const mdBorders =
            idx < 2 ? 'md:border-b md:border-line xl:border-b-0' : '';
          const mdRight = idx % 2 === 0 ? 'md:border-r md:border-line' : '';

          return (
            <motion.article
              key={item.name}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: ARCH_EASE }}
              className={`flex flex-col justify-between gap-6 p-6 ${mdBorders} ${mdRight}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center border border-accent/30 bg-accent/10 text-accent">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-[9px] font-semibold tracking-[0.08em] text-subtle">
                    {item.num} / {item.tag}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-semibold tracking-tight text-ink">
                  {item.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-dim">{item.role}</p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
                <span className="border border-line-strong bg-panel px-2 py-0.5 font-mono text-[9px] font-semibold text-subtle">
                  {item.badge}
                </span>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-accent transition-opacity hover:opacity-80"
                >
                  {item.ctaLabel}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* ArgosX Deployed Scan Results Placeholder */}
      <div className="mt-6 border border-dashed border-line-strong bg-panel/60 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.08em] text-accent">
              <ShieldCheck className="h-3.5 w-3.5" />
              ARGOSX DEPLOYMENT SCAN REPORT
            </div>
            <h3 className="mt-1 text-sm font-semibold text-ink">
              Live Security, Accessibility &amp; SEO Verification Placeholder
            </h3>
            <p className="mt-1 text-xs text-dim">
              Drop your deployed ArgosX scan screenshot or walkthrough clip in{' '}
              <code className="border border-line bg-code px-1.5 py-0.5 font-mono text-[10px] text-ink">
                client/public/argosx-scan.png
              </code>{' '}
              to render the final verification capture here.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 border border-line-strong bg-surface px-3 py-1 font-mono text-[10px] font-semibold text-subtle">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            SCAN MEDIA SLOT · READY
          </span>
        </div>

        <div className="mt-4 flex min-h-[160px] flex-col items-center justify-center gap-2.5 border border-line bg-surface px-6 py-8 text-center">
          <span className="flex h-10 w-10 items-center justify-center border border-accent/30 bg-accent/10 text-accent">
            <ImagePlus className="h-5 w-5" />
          </span>
          <div className="font-mono text-xs font-semibold text-ink">
            ARGOSX DEPLOYED SCAN SCREENSHOT / VIDEO PLACEHOLDER
          </div>
          <div className="max-w-lg text-[11px] leading-relaxed text-dim">
            Hardened via ArgosX audit findings: strict security &amp; CSP headers, WCAG AA light/dark
            contrast ratios, landmark semantics, heading hierarchy, and OpenGraph metadata.
          </div>
        </div>
      </div>
    </section>
  );
}
