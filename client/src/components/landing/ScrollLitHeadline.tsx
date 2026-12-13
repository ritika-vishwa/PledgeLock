import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

function ScrollWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = (index / total) * 0.72;
  const end = Math.min(1, start + 0.28);
  const opacity = useTransform(progress, [start, end], [0.68, 1]);
  const y = useTransform(progress, [start, end], [4, 0]);

  return (
    <motion.span style={{ opacity, y }} className="mr-[0.26em] inline-block">
      {word}
    </motion.span>
  );
}

export function ScrollLitHeadline({ text }: { text: string }) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const reducedMotion = useReducedMotion();
  const words = text.split(' ');

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.88', 'end 0.45'],
  });

  if (reducedMotion) {
    return (
      <h3 className="mt-2 text-xl font-semibold tracking-tight text-ink">
        {text}
      </h3>
    );
  }

  return (
    <h3
      ref={containerRef}
      className="mt-2 text-xl font-semibold tracking-tight text-ink"
    >
      {words.map((word, index) => (
        <ScrollWord
          key={`${word}-${index}`}
          word={word}
          index={index}
          total={words.length}
          progress={scrollYProgress}
        />
      ))}
    </h3>
  );
}
