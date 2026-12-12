const SAFEGUARDS = [
  {
    header: "ZERO-TRUST INPUTS",
    body: "Every receipt payload is schema-validated and canonicalized prior to hashing so field reordering never alters signatures.",
  },
  {
    header: "APPEND-ONLY LOGS",
    body: "Custody history records are strictly additive. Prior pledge transitions cannot be mutated or silently purged.",
  },
  {
    header: "CONFLICT-FIRST API",
    body: "Duplicate lien attempts fail fast with deterministic HTTP 409 payloads and structured conflict attribution.",
  },
  {
    header: "CRYPTOGRAPHIC PROOFS",
    body: "Independent auditors can recompute SHA-256 digests and chain hashes offline without trusting registry uptime.",
  },
  {
    header: "ROLE-SCOPED ACCESS",
    body: "Warehouses issue receipts, lenders acquire or release liens, and regulators inspect proofs with strict token scopes.",
  },
  {
    header: "DETERMINISTIC STATE",
    body: "Partial unique indexes guarantee at most one active pledge document per warehouse receipt across every shard.",
  },
] as const;

export function SafeguardsFooter() {
  return (
    <section
      id="safeguards"
      className="relative max-w-7xl mx-auto px-6 pt-24 pb-16 border-t border-white/10"
    >
      <div className="space-y-3 mb-12">
        <div className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400">
          PROTOCOL SAFEGUARDS
        </div>
        <h2 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.08]">
          <span className="text-white">Hard invariants. </span>
          <span className="text-[#E11D48]">No soft overrides.</span>
        </h2>
      </div>

      {/* 2x3 Safeguards Grid inside single bordered container */}
      <div className="border border-white/10 bg-white/10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px">
        {SAFEGUARDS.map((item) => (
          <div
            key={item.header}
            className="bg-[#0B0B0D] hover:bg-[#111114] transition-colors p-7 space-y-3"
          >
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-white">
              {item.header}
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {item.body}
            </p>
          </div>
        ))}
      </div>

      {/* Minimal Footer */}
      <footer className="mt-20 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <polygon
              points="12,2 21,7 21,17 12,22 3,17 3,7"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <rect x="9.5" y="9.5" width="5" height="5" fill="#E11D48" />
          </svg>
          <span className="font-sans font-semibold text-sm tracking-tight text-white">
            PLEDGELOCK
          </span>
          <span className="font-mono text-xs text-zinc-500">
            © 2026 PledgeLock Registry
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
          <a href="#overview" className="hover:text-white transition-colors">
            Overview
          </a>
          <a href="#demo" className="hover:text-white transition-colors">
            Demo
          </a>
          <a href="#workflow" className="hover:text-white transition-colors">
            Workflow
          </a>
          <a href="#architecture" className="hover:text-white transition-colors">
            Architecture
          </a>
          <a href="#safeguards" className="hover:text-white transition-colors">
            Safeguards
          </a>
        </div>
      </footer>
    </section>
  );
}
