import { motion, useReducedMotion } from 'framer-motion';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface ThreatCell {
  vectorCode: string;
  title: string;
  mitigation: string;
}

const THREAT_MATRIX: readonly ThreatCell[] = [
  {
    vectorCode: 'ATTACK VECTOR 01',
    title: 'Concurrent Double-Pledge',
    mitigation:
      'Blocked atomically at the database layer by MongoDB E11000 partial unique indexes on { receiptId, status: "ACTIVE" }.',
  },
  {
    vectorCode: 'ATTACK VECTOR 02',
    title: 'Payload Tampering',
    mitigation:
      'Caught immediately via canonical JSON serialization and SHA-256 digest verification on every read and transfer.',
  },
  {
    vectorCode: 'ATTACK VECTOR 03',
    title: 'Issuer Repudiation',
    mitigation:
      "Prevented by ed25519 cryptographic signatures bound to the warehouse operator's public key at issuance.",
  },
  {
    vectorCode: 'ATTACK VECTOR 04',
    title: 'History Rewriting',
    mitigation:
      'Exposed instantly because every custody event embeds the cryptographic hash of the previous block.',
  },
];

export function ThreatModelGrid() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="threat-model"
      aria-label="Security and Threat Model"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <ScrollReveal>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              THREAT MODEL
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Designed to. <span className="text-accent">Fail closed.</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-[1.7] text-dim">
            Every fraud vector maps to an explicit storage or cryptographic invariant that refuses to
            degrade silently.
          </p>
        </div>
      </ScrollReveal>

      {/* Bordered 2x2 Matrix */}
      <div className="grid grid-cols-1 border border-line bg-surface md:grid-cols-2">
        {THREAT_MATRIX.map((cell, idx) => {
          const bottomBorder =
            idx < 2 ? 'border-b border-line' : idx === 2 ? 'border-b border-line md:border-b-0' : '';
          const rightBorder = idx % 2 === 0 ? 'md:border-r md:border-line' : '';

          return (
            <motion.div
              key={cell.vectorCode}
              initial={reducedMotion ? false : { opacity: 0, y: 38, scale: 0.96, filter: 'blur(4px)' }}
              whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              viewport={{ once: true, amount: 0.18, margin: '0px 0px -70px 0px' }}
              transition={{ duration: 0.65, delay: idx * 0.1, ease: ARCH_EASE }}
              className={`flex flex-col justify-between gap-5 p-6 sm:p-8 ${bottomBorder} ${rightBorder}`}
            >
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.1em] text-subtle">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
                  {cell.vectorCode}
                </div>
                <h3 className="mt-2.5 text-lg font-semibold tracking-tight text-ink sm:text-xl">
                  {cell.title}
                </h3>
              </div>

              <div className="border-t border-line pt-4">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.08em] text-accent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  MITIGATION
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-dim sm:text-sm">
                  {cell.mitigation}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
