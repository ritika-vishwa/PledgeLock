import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { BrandLogo } from '../shared/BrandLogo';
import { Button } from '../ui/button';
import { ScrollReveal } from './ScrollReveal';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function FooterSection({ demoTarget }: { demoTarget: string }) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="mt-auto">
      {/* Pre-Footer Conversion Banner */}
      <section
        aria-label="Launch PledgeLock Registry"
        className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
      >
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.4, ease: ARCH_EASE }}
          className="relative overflow-hidden border border-line bg-surface p-8 sm:p-12"
        >
          {/* Radial emerald glow pinned to top center edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.14),transparent_60%)]"
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
                READY FOR DEPLOYMENT
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink sm:text-4xl">
                Stop double-pledging.{' '}
                <span className="text-accent">Lock your first receipt.</span>
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-dim sm:text-sm">
                Run live 409 Conflict double-pledge blocking, test canonical SHA-256 tamper gates,
                and export offline verify-proofpack.js bundles in under a minute.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to={demoTarget}>
                <Button size="lg">
                  Launch Live Registry <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/docs">
                <Button variant="secondary" size="lg">
                  View API Reference <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 4-Column Architectural Footer */}
      <footer className="border-t border-line bg-canvas/90 pt-16 pb-10">
        <div className="mx-auto w-[min(1380px,calc(100%-40px))] lg:w-[min(1380px,calc(100%-96px))]">
          <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand + Status Pill */}
            <ScrollReveal className="lg:col-span-5">
              <Link to="/" aria-label="PledgeLock home">
                <BrandLogo />
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-dim">
                Real-time collateral pledge registry enforcing single-lien integrity and canonical
                cryptographic verification for Indian warehouse receipts.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 border border-line bg-surface px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-accent">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
                ALL SYSTEMS OPERATIONAL · 99.98%
              </div>
            </ScrollReveal>

            {/* Product */}
            <ScrollReveal delay={0.05} className="lg:col-span-2">
              <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-subtle uppercase">
                Product
              </div>
              <ul className="mt-4 space-y-2.5 text-xs text-dim">
                <li>
                  <a href="#top" className="transition-colors hover:text-ink">
                    Overview
                  </a>
                </li>
                <li>
                  <a href="#walkthrough" className="transition-colors hover:text-ink">
                    Workflow
                  </a>
                </li>
                <li>
                  <a href="#architecture" className="transition-colors hover:text-ink">
                    Architecture
                  </a>
                </li>
                <li>
                  <a href="#roadmap" className="transition-colors hover:text-ink">
                    Roadmap
                  </a>
                </li>
              </ul>
            </ScrollReveal>

            {/* Developers */}
            <ScrollReveal delay={0.1} className="lg:col-span-3">
              <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-subtle uppercase">
                Developers
              </div>
              <ul className="mt-4 space-y-2.5 text-xs text-dim">
                <li>
                  <Link to="/docs" className="transition-colors hover:text-ink">
                    API Reference
                  </Link>
                </li>
                <li>
                  <a href="#live-audit-terminal" className="transition-colors hover:text-ink">
                    Proof Pack CLI
                  </a>
                </li>
                <li>
                  <a href="#threat-model" className="transition-colors hover:text-ink">
                    Threat Model
                  </a>
                </li>
                <li>
                  <a href="#faq" className="transition-colors hover:text-ink">
                    FAQ
                  </a>
                </li>
              </ul>
            </ScrollReveal>

            {/* Project */}
            <ScrollReveal delay={0.15} className="lg:col-span-2">
              <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-subtle uppercase">
                Project
              </div>
              <ul className="mt-4 space-y-2.5 text-xs text-dim">
                <li>
                  <a href="#about" className="transition-colors hover:text-ink">
                    About
                  </a>
                </li>
                <li>
                  <a href="#sponsors" className="transition-colors hover:text-ink">
                    Sponsors
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/ritika-vishwa/PledgeLock"
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-ink"
                  >
                    GitHub
                  </a>
                </li>
                <li>
                  <Link to={demoTarget} className="transition-colors hover:text-ink">
                    Live Demo
                  </Link>
                </li>
                <li>
                  <Link to="/verify" className="transition-colors hover:text-ink">
                    Contact / Verify
                  </Link>
                </li>
              </ul>
            </ScrollReveal>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-line pt-6 text-[10px] text-subtle sm:flex-row sm:items-center">
            <span>© 2026 PledgeLock. All rights reserved.</span>
            <span className="font-mono tracking-[0.08em]">
              BUILT FOR DETERMINISTIC COLLATERAL INTEGRITY
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
