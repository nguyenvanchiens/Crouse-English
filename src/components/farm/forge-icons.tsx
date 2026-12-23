/**
 * The anvil's small pictures: the materials as pixel art (an enhance stone, a lucky clover, a ward scroll, a blessed
 * stone), a weapon's icon lit up by how high it is struck (a glow from +4, a gleam running over it from +7, a ring of
 * light turning behind it and twinkles at +10), and the colours a level's number is written in.
 */
import type { CSSProperties } from "react";
import type { Tier, WeaponId } from "@/content/battle";
import { plusGlow, type MatId } from "@/content/forge";

/** each picture: rows of letters, each letter a colour ("." for none) */
const ART: Record<MatId, { rows: string[]; pal: Record<string, string> }> = {
  stone: {
    rows: ["...OOOOOO...", "..OWaaabbO..", ".OWaaabbbcO.", "OaaaabbbbccO", "OddddddddddO", ".ObbbbbcccO.", "..ObbbcccO..", "...ObbccO...", "....OccO....", ".....OO....."],
    pal: { O: "#16234a", W: "#ffffff", a: "#bfe3ff", b: "#6fb6ff", c: "#2f6fd6", d: "#1f4aa0" },
  },
  blessed: {
    rows: ["S..OOOOOO..S", "..OWaaabbO..", ".OWaaabbbcO.", "OaaaabbbbccO", "OddddddddddO", ".ObbbbbcccO.", "..ObbbcccO..", "S..ObbccO...", "....OccO...S", ".....OO....."],
    pal: { O: "#5a3a08", W: "#ffffff", a: "#fff1a8", b: "#ffd23f", c: "#e0a020", d: "#b07010", S: "#fff6c8" },
  },
  charm: {
    rows: ["..OO...OO..", ".OaaO.OaaO.", "OabaaOaabaO", "OaabaOabaaO", ".OaabObaaO.", "..OOObOOO..", ".OaabObaaO.", "OaabaOabaaO", "OabaaOaabaO", ".OaaOcOaaO.", "..OO.c.OO..", ".....c....."],
    pal: { O: "#14401c", a: "#5fd35a", b: "#2f9a3a", c: "#2f7a2a" },
  },
  ward: {
    rows: [".OOOOOOOOO..", "OrrrrrrrrrO.", "OOOOOOOOOOO.", ".OpppppppO..", ".OpllllppO..", ".OpppppppO..", ".OplllpppO..", ".OpppppRRO..", ".OppppRRRO..", "OOOOOOOOOOO.", "OrrrrrrrrrO.", ".OOOOOOOOO.."],
    pal: { O: "#4a2e14", r: "#c08a50", p: "#f3e0b5", l: "#a07850", R: "#c0392b" },
  },
};

/** a material as a pixel picture, `size` pixels tall */
export function MatIcon({ id, size = 20, className = "" }: { id: MatId; size?: number; className?: string }) {
  const { rows, pal } = ART[id];
  const w = Math.max(...rows.map((r) => r.length));
  const rects: { x: number; y: number; n: number; c: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") {
        x++;
        continue;
      }
      let n = 1;
      while (row[x + n] === ch) n++;
      rects.push({ x, y, n, c: pal[ch] });
      x += n;
    }
  });
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${rows.length}`} width={(size * w) / rows.length} height={size} shapeRendering="crispEdges" className={`inline-block shrink-0 align-[-0.2em] ${className}`}>
      {rects.map((r, k) => (
        <rect key={k} x={r.x} y={r.y} width={r.n} height={1} fill={r.c} />
      ))}
    </svg>
  );
}

const rgb = (c: readonly number[], a = 1) => `rgba(${c.join(",")},${a})`;

/** a level's colour for a number on a dark badge: white below +4 */
export const plusLabel = (n: number) => {
  const c = plusGlow(n);
  return c ? rgb(c) : "#ffffff";
};

/** a level's number in its colours: silver below +4, then blue, violet, gold; a dark edge so it reads on anything */
export function plusText(n: number): CSSProperties {
  const c = plusGlow(n);
  const mid = c ? rgb(c) : "#d9dde8";
  const deep = c ? rgb(c.map((v) => Math.round(v * 0.55))) : "#8a90a0";
  return {
    backgroundImage: `linear-gradient(180deg, #ffffff 0%, ${mid} 48%, ${deep} 100%)`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    filter: `drop-shadow(0 2px 0 #120a0e) drop-shadow(0 0 1px #120a0e)${c && n >= 7 ? ` drop-shadow(0 0 6px ${rgb(c, 0.7)})` : ""}`,
  };
}

/** a weapon's icon, lit up by how high it is struck */
export function PlusWeaponIcon({ id, tier, plus, size = 32, className = "" }: { id: WeaponId; tier: Tier; plus: number; size?: number; className?: string }) {
  const c = plusGlow(plus);
  const src = `/battle/weapon-${id}${tier > 1 ? `-${tier}` : ""}.png`;
  const mask: CSSProperties = { maskImage: `url(${src})`, WebkitMaskImage: `url(${src})`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" };
  return (
    <span className={`relative inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }}>
      {plus >= 10 && c && (
        <span
          aria-hidden
          className="plus-spin absolute inset-[-14%] rounded-full blur-[3px]"
          style={{ background: `conic-gradient(from 0deg, transparent 0%, ${rgb(c, 0.75)} 12%, transparent 25%, ${rgb(c, 0.75)} 37%, transparent 50%, ${rgb(c, 0.75)} 62%, transparent 75%, ${rgb(c, 0.75)} 87%, transparent 100%)` }}
        />
      )}
      {c && <span aria-hidden className="plus-pulse absolute inset-[6%] rounded-full" style={{ background: `radial-gradient(circle, ${rgb(c, plus >= 7 ? 0.65 : 0.5)} 0%, transparent 70%)` }} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- a 32-pixel sprite, nothing to optimise */}
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className="relative [image-rendering:pixelated]"
        style={c ? { filter: `drop-shadow(0 0 1px ${rgb(c)}) drop-shadow(0 0 ${plus >= 7 ? 3 : 2}px ${rgb(c, 0.9)})` } : undefined}
      />
      {plus >= 7 && (
        <span
          aria-hidden
          className="plus-shine absolute inset-0"
          style={{ ...mask, backgroundImage: "linear-gradient(115deg, transparent 40%, rgba(255,255,255,0.95) 50%, transparent 60%)", backgroundSize: "300% 100%" }}
        />
      )}
      {plus >= 10 &&
        c &&
        (
          [
            ["8%", "12%", "0s"],
            ["78%", "6%", "0.55s"],
            ["84%", "70%", "1.1s"],
          ] as const
        ).map(([left, top, delay]) => (
          <span
            key={left}
            aria-hidden
            className="plus-twinkle absolute size-[22%] bg-white"
            style={{ left, top, animationDelay: delay, clipPath: "polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)", boxShadow: `0 0 4px ${rgb(c)}` }}
          />
        ))}
    </span>
  );
}
