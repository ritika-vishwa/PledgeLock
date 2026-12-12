interface FeatureCard {
  num: string;
  title: string;
  caption: string;
  diagram: "index" | "sha" | "chain" | "telemetry" | "export";
}

const FEATURES: readonly FeatureCard[] = [
  {
    num: "01",
    title: "Partial Unique Indexes",
    caption:
      "Storage-layer uniqueness on active receipt IDs blocks concurrent liens before commit.",
    diagram: "index",
  },
  {
    num: "02",
    title: "SHA-256 Verification",
    caption:
      "Canonical payload hashing detects single-byte tampering across weight or grade fields.",
    diagram: "sha",
  },
  {
    num: "03",
    title: "Custody Hash Chain",
    caption:
      "Each lifecycle event embeds the prior digest for tamper-evident chronology.",
    diagram: "chain",
  },
  {
    num: "04",
    title: "Lender Conflict Telemetry",
    caption:
      "Immediate HTTP 409 alerts pinpoint duplicate pledge attempts by institution and timestamp.",
    diagram: "telemetry",
  },
  {
    num: "05",
    title: "Instant Audit Export",
    caption:
      "Signed JSON proof bundles let examiners verify chain integrity offline in milliseconds.",
    diagram: "export",
  },
] as const;

function MicroDiagram({ type }: { type: FeatureCard["diagram"] }) {
  switch (type) {
    case "index":
      return (
        <svg viewBox="0 0 200 72" className="w-full h-18" fill="none">
          <line
            x1="0"
            y1="36"
            x2="200"
            y2="36"
            stroke="#52525B"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <rect
            x="14"
            y="18"
            width="52"
            height="36"
            stroke="#FFFFFF"
            strokeWidth="1"
            fill="#0B0B0D"
          />
          <rect x="26" y="30" width="28" height="12" fill="#FFFFFF" />
          <path d="M66 36H122" stroke="#FFFFFF" strokeWidth="1" />
          <rect
            x="122"
            y="14"
            width="64"
            height="44"
            stroke="#52525B"
            strokeWidth="1"
            fill="#0B0B0D"
          />
          <circle cx="154" cy="36" r="7" stroke="#E11D48" strokeWidth="1.5" />
          <line x1="149" y1="31" x2="159" y2="41" stroke="#E11D48" strokeWidth="1.5" />
        </svg>
      );

    case "sha":
      return (
        <svg viewBox="0 0 200 72" className="w-full h-18" fill="none">
          <rect x="10" y="16" width="180" height="40" stroke="#52525B" strokeWidth="1" strokeDasharray="2 2" />
          <rect x="20" y="26" width="18" height="20" fill="#52525B" />
          <rect x="44" y="26" width="18" height="20" fill="#FFFFFF" />
          <rect x="68" y="26" width="18" height="20" fill="#52525B" />
          <rect x="92" y="26" width="18" height="20" fill="#E11D48" />
          <rect x="116" y="26" width="18" height="20" fill="#FFFFFF" />
          <rect x="140" y="26" width="18" height="20" fill="#52525B" />
          <rect x="164" y="26" width="18" height="20" fill="#FFFFFF" />
        </svg>
      );

    case "chain":
      return (
        <svg viewBox="0 0 200 72" className="w-full h-18" fill="none">
          <line x1="28" y1="36" x2="172" y2="36" stroke="#52525B" strokeWidth="1" />
          <rect x="16" y="22" width="28" height="28" stroke="#FFFFFF" strokeWidth="1" fill="#0B0B0D" />
          <rect x="64" y="22" width="28" height="28" stroke="#FFFFFF" strokeWidth="1" fill="#0B0B0D" />
          <rect x="112" y="22" width="28" height="28" stroke="#E11D48" strokeWidth="1.2" fill="#0B0B0D" />
          <rect x="160" y="22" width="28" height="28" stroke="#52525B" strokeWidth="1" fill="#0B0B0D" />
          <circle cx="30" cy="36" r="3" fill="#FFFFFF" />
          <circle cx="78" cy="36" r="3" fill="#FFFFFF" />
          <circle cx="126" cy="36" r="3.5" fill="#E11D48" />
          <circle cx="174" cy="36" r="3" fill="#52525B" />
        </svg>
      );

    case "telemetry":
      return (
        <svg viewBox="0 0 200 72" className="w-full h-18" fill="none">
          <line x1="12" y1="58" x2="188" y2="58" stroke="#52525B" strokeWidth="1" />
          <rect x="20" y="34" width="14" height="24" fill="#52525B" />
          <rect x="44" y="26" width="14" height="32" fill="#FFFFFF" />
          <rect x="68" y="38" width="14" height="20" fill="#52525B" />
          <rect x="92" y="14" width="14" height="44" fill="#E11D48" />
          <rect x="116" y="30" width="14" height="28" fill="#FFFFFF" />
          <rect x="140" y="42" width="14" height="16" fill="#52525B" />
          <rect x="164" y="22" width="14" height="36" fill="#FFFFFF" />
        </svg>
      );

    case "export":
      return (
        <svg viewBox="0 0 200 72" className="w-full h-18" fill="none">
          <rect x="24" y="12" width="152" height="48" stroke="#52525B" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="38" y1="26" x2="118" y2="26" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="38" y1="36" x2="146" y2="36" stroke="#52525B" strokeWidth="1.5" />
          <line x1="38" y1="46" x2="102" y2="46" stroke="#52525B" strokeWidth="1.5" />
          <rect x="142" y="20" width="20" height="20" stroke="#E11D48" strokeWidth="1.2" fill="#0B0B0D" />
          <path d="M148 30L152 34L158 26" stroke="#E11D48" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function FeatureStrip() {
  return (
    <section className="relative max-w-7xl mx-auto px-6 py-24 md:py-28 border-t border-white/10">
      <div className="space-y-3 mb-12">
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
          CORE PRIMITIVES
        </div>
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.08]">
          <span className="text-white">Five primitives. </span>
          <span className="text-[#E11D48]">Zero spreadsheets.</span>
        </h2>
      </div>

      {/* Horizontal scroll on narrow viewports, 5-column strict grid on desktop */}
      <div className="flex xl:grid xl:grid-cols-5 gap-4 overflow-x-auto no-scrollbar pb-2">
        {FEATURES.map((card) => (
          <article
            key={card.num}
            className="min-w-[260px] xl:min-w-0 flex-1 border border-white/10 bg-[#111114] hover:border-white/25 transition-colors p-6 flex flex-col justify-between gap-6"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#E11D48]">
                  {card.num}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  PRIMITIVE
                </span>
              </div>

              <div className="border border-white/10 bg-[#0B0B0D] p-3">
                <MicroDiagram type={card.diagram} />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white tracking-tight">
                {card.title}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {card.caption}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
