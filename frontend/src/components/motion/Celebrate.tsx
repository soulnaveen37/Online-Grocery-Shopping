"use client";

import { motion } from "motion/react";
import { useMemo } from "react";

const COLORS = ["#f26a1b", "#fbbf24", "#fb7185", "#34d399", "#60a5fa", "#a78bfa"];

/** One-shot confetti burst from the centre. */
export function Confetti({ count = 46 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Deterministic pseudo-random so render stays pure.
        const r = (n: number) => {
          const x = Math.sin(i * 9301 + n * 49297) * 233280;
          return x - Math.floor(x);
        };
        const angle = r(1) * Math.PI * 2;
        const dist = 140 + r(2) * 220;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 120,
          rotate: r(3) * 720 - 360,
          size: 6 + r(4) * 8,
          color: COLORS[i % COLORS.length],
          round: r(5) > 0.5,
          delay: r(6) * 0.15,
        };
      }),
    [count],
  );

  return (
    <div className="pointer-events-none absolute left-1/2 top-1/3 z-10" aria-hidden>
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: p.size, height: p.round ? p.size : p.size * 0.45, background: p.color, borderRadius: p.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 260], opacity: [1, 1, 0], rotate: p.rotate, scale: 1 }}
          transition={{ duration: 1.8, delay: p.delay, ease: [0.15, 0.8, 0.3, 1], times: [0, 0.45, 1] }}
        />
      ))}
    </div>
  );
}

/** Circle + checkmark that draw themselves. */
export function AnimatedCheck({ size = 96 }: { size?: number }) {
  return (
    <motion.svg width={size} height={size} viewBox="0 0 52 52" initial="hidden" animate="show" aria-hidden>
      <motion.circle
        cx="26"
        cy="26"
        r="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        variants={{ hidden: { pathLength: 0, opacity: 0 }, show: { pathLength: 1, opacity: 1, transition: { duration: 0.6, ease: "easeOut" } } }}
      />
      <motion.path
        d="M15 27 l7 7 l15 -16"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { delay: 0.55, duration: 0.4, ease: "easeOut" } } }}
      />
    </motion.svg>
  );
}
