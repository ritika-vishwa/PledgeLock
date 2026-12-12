import type { ComponentType, SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import {
  AdaptionIcon,
  ArgosXIcon,
  FeatherlessIcon,
  GraphifyIcon,
  MongoDbIcon,
} from '../shared/SponsorIcons';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SponsorCardItem {
  num: string;
  tag: string;
  name: string;
  role: string;
  badge: string;
  ctaLabel: string;
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export function SponsorStackSection({ demoTarget }: { demoTarget: string }) {
  const reducedMotion = useReducedMotion();

  const sponsors: readonly SponsorCardItem[] = [
    {
      num: '01',
      tag: 'DATABASE INTERLOCK',
      name: 'MongoDB Atlas',
      role: 'Enforces single-lien collateral integrity atomically via partial unique index E11000 on in-flight and active pledges.',
      badge: 'E11000 INDEX',
      ctaLabel: 'Test live lock',
      to: demoTarget,
      icon: MongoDbIcon,
    },
    {
      num: '02',
      tag: 'AI COMPLIANCE',
      name: 'Featherless AI',
      role: 'Runs serverless Qwen2.5-7B-Instruct inference to generate statutory 4-bullet WDRA incident briefs on blocked fraud events.',
      badge: 'QWEN2.5-7B LLM',
      ctaLabel: 'Open Audit Briefs',
      to: demoTarget,
      icon: FeatherlessIcon,
    },
    {
      num: '03',
      tag: 'SYNTHETIC DATASET',
      name: 'Adaption AI',
      role: 'Generated our 36-receipt pan-India agri-warehouse fraud suite (WR-2026-0001 to 0036) and risk distribution benchmarks.',
      badge: '36 INDIAN e-NWRs',
      ctaLabel: 'Inspect Registry',
      to: '/verify',
      icon: AdaptionIcon,
    },
    {
      num: '04',
      tag: 'DEPLOYMENT AUDIT',
      name: 'ArgosX',
      role: 'Audited live production deployment security headers, WCAG AA color contrast ratios, semantic landmarks, and SEO metadata.',
      badge: 'SECURITY & A11Y',
      ctaLabel: 'Read API Spec',
      to: '/docs',
      icon: ArgosXIcon,
    },
    {
      num: '05',
      tag: 'CODE ARCHITECTURE',
      name: 'Graphify',
      role: 'Traced full-stack call paths across client and server to verify SHA-256, E11000, and Proof Pack boundaries in our architecture map.',
      badge: '678-NODE GRAPH',
      ctaLabel: 'View Docs',
      to: '/docs',
      icon: GraphifyIcon,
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
            POWERED BY · 5 INFRASTRUCTURE &amp; HACKODISHA SPONSORS
          </div>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
            Production stack. <span className="text-accent">Built across five platforms.</span>
          </h2>
        </div>
        <p className="max-w-xs text-xs leading-[1.7] text-dim">
          Every sponsor powers a concrete production layer—storage locking, AI compliance, synthetic
          benchmarks, deployment hardening, and code-graph verification.
        </p>
      </div>

      {/* 5-Sponsor Unified Grid (uses 1px line gap background for crisp hairlines on every breakpoint) */}
      <div className="grid grid-cols-1 gap-px border border-line bg-line md:grid-cols-2 xl:grid-cols-5">
        {sponsors.map((item, idx) => {
          const Icon = item.icon;
          const spanLastOnTablet =
            idx === sponsors.length - 1 ? 'md:col-span-2 xl:col-span-1' : '';

          return (
            <motion.article
              key={item.name}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: ARCH_EASE }}
              className={`flex flex-col justify-between gap-6 bg-surface p-6 ${spanLastOnTablet}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center border border-accent/30 bg-accent/10 text-accent">
                    <Icon className="h-4.5 w-4.5" />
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
    </section>
  );
}
