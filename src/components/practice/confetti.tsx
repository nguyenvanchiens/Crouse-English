"use client";

import { useState, type CSSProperties } from "react";

const COLORS = ["var(--color-tangerine)", "var(--color-sun)", "var(--color-leaf)", "var(--color-grape)", "var(--color-sky-deep)"];

/** Confetti thrown once over the screen: a finished session. Hidden for reduced motion (globals.css). */
export function Confetti({ count = 40 }: { count?: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      fall: 1.9 + Math.random() * 1.5,
      drift: (Math.random() - 0.5) * 180,
      spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 9,
      color: COLORS[i % COLORS.length],
      round: Math.random() > 0.7,
    })),
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece absolute top-0 border border-ink/40"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              background: p.color,
              borderRadius: p.round ? 999 : 2,
              "--delay": `${p.delay}s`,
              "--fall": `${p.fall}s`,
              "--drift": `${p.drift}px`,
              "--spin": `${p.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
