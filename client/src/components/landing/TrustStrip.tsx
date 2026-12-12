const TRUST_ITEMS = [
  {
    header: "ATOMIC LOCKS",
    description: "Partial unique indexes block duplicate liens.",
  },
  {
    header: "TAMPER-EVIDENT",
    description: "SHA-256 hashing validates every receipt payload.",
  },
  {
    header: "CUSTODY CHAIN",
    description: "Hash-linked audit trail from issue to release.",
  },
  {
    header: "SUB-50MS VERIFY",
    description: "Instant lender checks before capital moves.",
  },
] as const;

export function TrustStrip() {
  return (
    <section
      aria-label="Core Guarantees"
      className="relative w-full border-y border-white/10 bg-[#0B0B0D]/80 backdrop-blur-sm"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">
        {TRUST_ITEMS.map((item) => (
          <div key={item.header} className="px-6 py-7 space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-200">
              {item.header}
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
