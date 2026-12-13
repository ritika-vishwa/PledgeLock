import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

const ARCH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'mongo-vs-blockchain',
    question: 'Why use MongoDB partial unique indexes instead of a blockchain?',
    answer:
      'Sub-50ms deterministic finality, zero gas fees, and standard enterprise operations, while still delivering cryptographic tamper-evidence via SHA-256 digests and hash-linked custody chains.',
  },
  {
    id: 'race-condition',
    question: 'What happens if two banks submit a pledge for the same receipt at the exact same millisecond?',
    answer:
      "MongoDB's atomic unique index guarantees exactly one write commits with 201 Created; the second deterministically fails with E11000 → 409 Conflict before loan disbursement.",
  },
  {
    id: 'offline-proof-pack',
    question: "How can an auditor verify a proof pack if PledgeLock's servers are offline?",
    answer:
      'Proof packs bundle the canonical receipt payload, ed25519 signature, public key, and custody chain hashes so verify-proofpack.js validates them completely offline with zero server calls.',
  },
  {
    id: 'release-and-repledge',
    question: 'Can a released receipt be pledged again legitimately?',
    answer:
      'Yes. Because the partial unique index filters only active in-flight pledges (status: "ACTIVE"), formally releasing a lien frees the slot for a fresh pledge while keeping the full prior custody history.',
  },
  {
    id: 'wms-integration',
    question: 'How does PledgeLock integrate with existing warehouse management systems?',
    answer:
      'Via a lightweight REST API and webhook layer—warehouse operators and lending origination systems plug into canonical issuance and lock checks without replacing legacy WMS/ERP databases.',
  },
];

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="faq"
      aria-label="Technical FAQ"
      className="mx-auto w-[min(1380px,calc(100%-40px))] py-16 lg:w-[min(1380px,calc(100%-96px))]"
    >
      <ScrollReveal>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-accent">
              <span className="h-px w-4 bg-accent" />
              TECHNICAL FAQ
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-ink">
              Hard questions. <span className="text-accent">Direct answers.</span>
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-[1.7] text-dim">
            Architecture decisions, database concurrency guarantees, and air-gapped verification
            details.
          </p>
        </div>
      </ScrollReveal>

      <div className="divide-y divide-line border-y border-line">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openId === item.id;
          return (
            <ScrollReveal key={item.id} delay={idx * 0.05} y={14}>
            <div className="bg-transparent">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-accent"
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-[10px] text-subtle">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm font-semibold tracking-tight text-ink sm:text-base">
                    {item.question}
                  </span>
                </div>
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.22, ease: ARCH_EASE }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center text-accent"
                >
                  <Plus className="h-4 w-4" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: ARCH_EASE }}
                    className="overflow-hidden"
                  >
                    <p className="pb-5 pl-8 text-xs leading-relaxed text-dim sm:max-w-3xl sm:text-sm">
                      {item.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}
