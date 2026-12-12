import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

const STATEMENT =
  "Warehouse receipt fraud thrives in the gap between paper ledgers and lender silos. When the same grain or metal is pledged to three banks at once, nobody knows until default. PledgeLock closes that gap with one deterministic source of truth.";

const WORDS = STATEMENT.split(" ");

interface ManifestoWordProps {
  word: string;
  index: number;
  total: number;
  scrollYProgress: MotionValue<number>;
  reducedMotion: boolean;
}

function ManifestoWord({
  word,
  index,
  total,
  scrollYProgress,
  reducedMotion,
}: ManifestoWordProps) {
  const start = index / total;
  const end = Math.min(1, start + 1.4 / total);
  const opacity = useTransform(scrollYProgress, [start, end], [0.15, 1]);

  if (reducedMotion) {
    return <span className="inline-block mr-[0.26em] text-white">{word}</span>;
  }

  return (
    <motion.span
      style={{ opacity }}
      className="inline-block mr-[0.26em] text-white will-change-[opacity]"
    >
      {word}
    </motion.span>
  );
}

export function ManifestoSection() {
  const containerRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.78", "end 0.42"],
  });

  return (
    <section
      ref={containerRef}
      className="relative max-w-5xl mx-auto px-6 py-32 md:py-44 text-center"
    >
      <div className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-400 mb-8">
        WHY IT EXISTS
      </div>

      <p className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
        {WORDS.map((word, index) => (
          <ManifestoWord
            key={`${word}-${index}`}
            word={word}
            index={index}
            total={WORDS.length}
            scrollYProgress={scrollYProgress}
            reducedMotion={prefersReducedMotion}
          />
        ))}
      </p>
    </section>
  );
}
