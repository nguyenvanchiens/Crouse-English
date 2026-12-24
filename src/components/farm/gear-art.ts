/**
 * The hunter's own gear as pixel pictures: one shape for each slot (a helm, a necklace, a glove, a boot), coloured
 * for each set (straw, leather, iron, storm blue, dragon red). As rows of letters for the page's pictures, and as a
 * canvas for a piece lying on the ground out in the lands.
 */
import type { Slot } from "@/content/hero-gear";

export const GEAR_ROWS: Record<Slot, string[]> = {
  helmet: [
    "....OOOO....",
    "..OOaWaaOO..",
    ".OaWaaaaabO.",
    ".OaaaaaaabO.",
    "OaaaaaaaabbO",
    "OddddddddddO",
    "OaaaOOOOabbO",
    "OaaO....ObbO",
    "OaO......ObO",
    ".O........O.",
  ],
  amulet: [
    "OO........OO",
    ".Od......dO.",
    "..Od....dO..",
    "...Od..dO...",
    "....OddO....",
    "...OOOOOO...",
    "..OaWaaabO..",
    "..OWaaaabO..",
    "..OaaaabbO..",
    "...OaabbO...",
    "....OOOO....",
  ],
  gloves: [
    "..O.O.O.....",
    ".OaOaOaO....",
    ".OaOaOaOO...",
    ".OaaaaaOaO..",
    ".OaWaaaaaO..",
    ".OaaaaaabO..",
    ".OaaaaabbO..",
    ".OddddddO...",
    ".OddddddO...",
    "..OOOOOO....",
  ],
  boots: [
    "..OOOOO.....",
    "..OaWaO.....",
    "..OaaaO.....",
    "..OaaaO.....",
    "..OaaabO....",
    "..OaaaabOOO.",
    "..OaaaaaabbO",
    "..OaaaaaabbO",
    ".OddddddddO.",
    "..OOOOOOOO..",
  ],
};

/** each set's colours: the body, its shade, the shine, the trim */
export const GEAR_PAL: readonly Record<string, string>[] = [
  { a: "#e8c46a", b: "#b08a3a", W: "#fff1b0", d: "#c0392b" },
  { a: "#a0703c", b: "#6e4a24", W: "#e0b27a", d: "#3f8a3a" },
  { a: "#b8c2cc", b: "#6f7a86", W: "#ffffff", d: "#3a5fb0" },
  { a: "#6fb6ff", b: "#2f6fd6", W: "#e8f6ff", d: "#ffd23f" },
  { a: "#e0483e", b: "#8a1f1a", W: "#ffb08a", d: "#ffcf3a" },
];
export const GEAR_INK = "#1f1b2e";

/** the coloured runs of a picture, row by row, for drawing as rectangles */
export function gearRuns(slot: Slot, set: number): { x: number; y: number; n: number; c: string }[] {
  const pal = { ...GEAR_PAL[set] ?? GEAR_PAL[0], O: GEAR_INK };
  const out: { x: number; y: number; n: number; c: string }[] = [];
  GEAR_ROWS[slot].forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") {
        x++;
        continue;
      }
      let n = 1;
      while (row[x + n] === ch) n++;
      out.push({ x, y, n, c: pal[ch as keyof typeof pal] ?? GEAR_INK });
      x += n;
    }
  });
  return out;
}

const cache = new Map<string, HTMLCanvasElement>();
/** a piece's picture as a canvas, 12 pixels wide (drawn once for each slot and set) */
export function gearCanvas(slot: Slot, set: number): HTMLCanvasElement {
  const key = `${slot}-${set}`;
  const had = cache.get(key);
  if (had) return had;
  const c = document.createElement("canvas");
  c.width = 12;
  c.height = 11;
  const ctx = c.getContext("2d")!;
  for (const r of gearRuns(slot, set)) {
    ctx.fillStyle = r.c;
    ctx.fillRect(r.x, r.y, r.n, 1);
  }
  cache.set(key, c);
  return c;
}
