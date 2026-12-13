import { ScrollReveal } from './ScrollReveal';

interface RoadmapMilestone {
  version: string;
  tag: string;
  live: boolean;
  title: string;
  summary: string;
  items: readonly string[];
}

const ROADMAP_STAGES: readonly RoadmapMilestone[] = [
  {
    version: 'v1.0',
    tag: 'LIVE',
    live: true,
    title: 'Deterministic Core Registry',
    summary: 'Production enforcement layer backing collateral pledges and custody chains today.',
    items: [
      'Core warehouse receipt registry',
      'MongoDB E11000 partial unique index interlock',
      'SHA-256 canonical digest verification',
      'Offline verify-proofpack.js audit bundles',
    ],
  },
  {
    version: 'v1.5',
    tag: 'NEXT',
    live: false,
    title: 'Institutional Workflow Automation',
    summary: 'Real-time multi-party event distribution and policy controls across bank desks.',
    items: [
      'Signed real-time lender webhooks',
      'Multi-signature lien release workflows',
      'Granular institutional RBAC & checker quotas',
    ],
  },
  {
    version: 'v2.0',
    tag: 'SCALE',
    live: false,
    title: 'Repository & ERP Fabric',
    summary: 'Direct depository federation and automated regulatory oversight at national scale.',
    items: [
      'Direct ERP / WMS warehouse connectors',
      'Automated WDRA & repository sync',
      'Cross-hub regional risk & LTV analytics',
    ],
  },
];

export function AboutRoadmapSection() {
  return (
    <section
      id="about"
      aria-label="About PledgeLock and Product Roadmap"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      {/* Top Block: About / Mission */}
      <ScrollReveal className="mb-10 max-w-3xl">
        <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
          <span className="h-px w-4 bg-accent" />
          ABOUT PLEDGELOCK
        </div>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
          Deterministic infrastructure. <span className="text-accent">Not manual reconciliation.</span>
        </h2>
        <p className="mt-4 text-sm leading-[1.75] text-dim sm:text-base">
          Agricultural and commodity credit fails in the blind spot between warehouse silos and
          bank origination desks. PledgeLock replaces post-facto paper audits with database-enforced
          single-lien locks, signed canonical payloads, and portable cryptographic proof packs so
          credit moves safely in milliseconds.
        </p>
      </ScrollReveal>

      {/* Bottom Block: 3-Column Horizontal Roadmap */}
      <div
        id="roadmap"
        className="grid grid-cols-1 divide-y divide-line border border-line bg-surface md:grid-cols-3 md:divide-x md:divide-y-0"
      >
        {ROADMAP_STAGES.map((stage, idx) => (
          <ScrollReveal
            key={stage.version}
            delay={idx * 0.08}
            className="flex flex-col justify-between gap-6 p-6 sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-ink">{stage.version}</span>
                <span
                  className={`inline-flex items-center gap-2 border px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.08em] ${
                    stage.live
                      ? 'border-accent/40 bg-accent/10 text-accent'
                      : 'border-line-strong bg-panel text-subtle'
                  }`}
                >
                  {stage.live ? (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                    </span>
                  ) : (
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-subtle" />
                  )}
                  {stage.tag}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold tracking-tight text-ink">
                {stage.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-dim">{stage.summary}</p>
            </div>

            <ul className="space-y-2 border-t border-line pt-4">
              {stage.items.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2 font-mono text-[11px] leading-relaxed text-dim"
                >
                  <span className={stage.live ? 'text-accent' : 'text-subtle'}>—</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
