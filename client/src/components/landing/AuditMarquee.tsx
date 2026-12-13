import { ScrollReveal } from './ScrollReveal';

interface TelemetryItem {
  text: string;
  tone: 'emerald' | 'crimson';
}

const TELEMETRY_ITEMS: readonly TelemetryItem[] = [
  { text: 'WR-8821 · LOCKED · 18ms · SHA256:4a9c...e1', tone: 'emerald' },
  { text: 'WR-4019 · 409 DOUBLE-PLEDGE BLOCKED · HDFC vs ICICI', tone: 'crimson' },
  { text: 'WR-7730 · CUSTODY TRANSFERRED · BLOCK #14', tone: 'emerald' },
  { text: 'WR-1042 · PROOF PACK VERIFIED · 0 TAMPER', tone: 'emerald' },
  { text: 'WR-9122 · SIGNATURE VALID · ED25519 · WH-AMD-07', tone: 'emerald' },
  { text: 'WR-5504 · 422 TAMPER REJECTED · QTY MISMATCH', tone: 'crimson' },
];

function MarqueePill({ item }: { item: TelemetryItem }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-3 font-mono text-[11px] tracking-[0.06em] text-dim">
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          item.tone === 'emerald' ? 'bg-[#10B981]' : 'bg-[#EF4444]'
        }`}
      />
      <span>{item.text}</span>
      <span className="text-subtle/60" aria-hidden="true">
        •
      </span>
    </span>
  );
}

export function AuditMarquee() {
  const repeated = [...TELEMETRY_ITEMS, ...TELEMETRY_ITEMS, ...TELEMETRY_ITEMS, ...TELEMETRY_ITEMS];

  return (
    <section
      aria-label="Live Registry Telemetry Feed"
      className="marquee-group w-full overflow-hidden border-t border-line bg-canvas/95 py-3.5"
      style={{
        maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
        WebkitMaskImage:
          'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
      }}
    >
      <ScrollReveal y={12} duration={0.45}>
        <div className="marquee-track-left flex w-max gap-6">
          {repeated.map((item, idx) => (
            <MarqueePill key={`${idx}-${item.text}`} item={item} />
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
