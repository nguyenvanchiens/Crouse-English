/**
 * A mount's legs, worked out from its standing picture so that they can be drawn again, jointed, as it runs: where
 * its belly ends, where its hind and front legs stand, how thick they are and their colours, and the columns below
 * the belly that are not legs (a long tail hanging down), which stay as drawn.
 */
export type MountLegs = {
  /** the first row below the belly, in the picture's pixels */
  top: number;
  /** the hind and the front legs' middles, in the picture's pixels from its left */
  hind: number;
  front: number;
  /** how thick a leg is, in the picture's pixels */
  width: number;
  /** the columns below the belly kept as drawn: [from, to) */
  keep: [number, number];
  fill: string;
  far: string;
  outline: string;
  hoof: string;
};

type Rgb = [number, number, number];
const lum = ([r, g, b]: Rgb) => 0.3 * r + 0.59 * g + 0.11 * b;
const css = ([r, g, b]: Rgb) => `rgb(${r},${g},${b})`;
const shade = ([r, g, b]: Rgb, k: number): Rgb => [Math.round(r * k), Math.round(g * k), Math.round(b * k)];

/** the commonest colour of these, leaving out any the test turns down */
function commonest(px: Rgb[], keep: (c: Rgb) => boolean = () => true): Rgb | null {
  const count = new Map<string, [Rgb, number]>();
  for (const c of px) {
    if (!keep(c)) continue;
    const k = c.join();
    const e = count.get(k);
    if (e) e[1]++;
    else count.set(k, [c, 1]);
  }
  let best: [Rgb, number] | null = null;
  for (const e of count.values()) if (!best || e[1] > best[1]) best = e;
  return best ? best[0] : null;
}

/**
 * from an animal's picture side on (RGBA, w × h, facing right or left): going up from its feet, the first row with an
 * unbroken stretch nearly half as long as the longest in the picture is its belly (a leg, or two seen one before the
 * other, is never as wide), below which are its legs; each hoof is a run of filled columns in the bottom
 * rows, those on the tail's side of the middle being the hind legs
 */
export function mountLegs(data: ArrayLike<number>, w: number, h: number, right: boolean): MountLegs {
  const on = (x: number, y: number) => data[(y * w + x) * 4 + 3] > 0;
  const at = (x: number, y: number): Rgb => {
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const rows = Array.from({ length: h }, (_, y) => {
    let best = 0;
    let n = 0;
    for (let x = 0; x < w; x++) {
      n = on(x, y) ? n + 1 : 0;
      best = Math.max(best, n);
    }
    return best;
  });
  const widest = Math.max(...rows);
  let top = Math.round(h * 0.62);
  for (let y = h - 1; y > 0; y--)
    if (rows[y] >= widest * 0.45) {
      top = y + 1;
      break;
    }
  top = Math.min(top, h - 4);
  const foot = Math.max(top, h - 1 - Math.max(2, Math.round((h - top) * 0.3)));
  const runs: [number, number][] = [];
  for (let x = 0; x < w; x++) {
    let hit = false;
    for (let y = foot; y < h; y++) if (on(x, y)) hit = true;
    if (!hit) continue;
    const last = runs[runs.length - 1];
    if (last && x - last[1] <= 1) last[1] = x + 1;
    else runs.push([x, x + 1]);
  }
  const hooves = runs.filter(([a, b]) => b - a >= 2);
  const legs = hooves.length >= 2 ? hooves : [[Math.round(w * 0.2), Math.round(w * 0.3)], [Math.round(w * 0.65), Math.round(w * 0.75)]];
  const mid = (legs[0][0] + legs[legs.length - 1][1]) / 2;
  const centre = ([a, b]: number[]) => (a + b) / 2;
  const left = legs.filter((r) => centre(r) < mid);
  const rightSide = legs.filter((r) => centre(r) >= mid);
  const mean = (rs: number[][]) => rs.reduce((s, r) => s + centre(r), 0) / Math.max(1, rs.length);
  const [hindRuns, frontRuns] = right ? [left, rightSide] : [rightSide, left];
  const widths = legs.map(([a, b]) => b - a).sort((a, b) => a - b);
  // a run as wide as two legs is a pair seen one before the other
  const one = widths[0] > 6 ? widths[0] / 2 : widths[0];
  const width = Math.max(3, Math.min(6, Math.round(one)));
  // what hangs on the tail's side of the hind legs (and before the front ones) stays
  const keep: [number, number] = right ? [0, Math.max(0, legs[0][0] - 2)] : [Math.min(w, legs[legs.length - 1][1] + 2), w];
  const leg: Rgb[] = [];
  const low: Rgb[] = [];
  for (const [a, b] of legs)
    for (let x = a; x < b; x++)
      for (let y = top; y < h; y++) if (on(x, y)) (y >= h - 2 ? low : leg).push(at(x, y));
  const all = [...leg, ...low];
  const darkest = all.reduce<Rgb | null>((d, c) => (!d || lum(c) < lum(d) ? c : d), null) ?? [60, 30, 40];
  const outline = commonest(all, (c) => lum(c) < lum(darkest) + 25) ?? darkest;
  // the legs' colour: the belly's, just above them, between the hind and the front legs (the legs as drawn are mostly
  // shading); failing that, the commonest of the legs' lighter half
  const belly: Rgb[] = [];
  const [b0, b1] = [Math.min(legs[0][0], legs[legs.length - 1][1]), Math.max(legs[0][0], legs[legs.length - 1][1])];
  for (let y = Math.max(0, top - 4); y < top; y++) for (let x = b0; x < b1; x++) if (on(x, y)) belly.push(at(x, y));
  const lit = leg.filter((c) => lum(c) > lum(outline) + 45).map(lum).sort((a, b) => a - b);
  const median = lit.length ? lit[Math.floor(lit.length / 2)] : 0;
  const fill =
    commonest(belly, (c) => lum(c) > lum(outline) + 45) ?? commonest(leg, (c) => lum(c) > lum(outline) + 45 && lum(c) >= median) ?? shade(outline, 2.2);
  const hoof = commonest(low, (c) => lum(c) > lum(outline) + 15 && Math.abs(lum(c) - lum(fill)) > 30) ?? shade(fill, 0.55);
  return {
    top,
    hind: mean(hindRuns.length ? hindRuns : [legs[0]]),
    front: mean(frontRuns.length ? frontRuns : [legs[legs.length - 1]]),
    width,
    keep,
    fill: css(fill),
    far: css(shade(fill, 0.78)),
    outline: css(outline),
    hoof: css(hoof),
  };
}

/**
 * where a hoof is at this point of its stride (0 to 1), from under its hip: on the ground for a little over half the
 * stride, pushing back from in front to behind, then lifted in an arc and brought forward
 */
export function hoofAt(u: number, reach: number, lift: number): { x: number; y: number } {
  const v = ((u % 1) + 1) % 1;
  const ground = 0.55;
  if (v < ground) return { x: reach * (1 - (2 * v) / ground), y: 0 };
  const s = (v - ground) / (1 - ground);
  return { x: -reach + reach * (1 - Math.cos(Math.PI * s)), y: -lift * Math.sin(Math.PI * s) };
}

/**
 * a leg of two bones from the hip to the hoof: where its joint is, bent forward (a front leg's knee) or back (a hind
 * leg's hock); y goes down, forward is +x
 */
export function kneeOf(hx: number, hy: number, fx: number, fy: number, upper: number, lower: number, forward: boolean): { x: number; y: number } {
  const dx = fx - hx;
  const dy = fy - hy;
  const d = Math.min(Math.hypot(dx, dy), upper + lower - 1e-3);
  const base = Math.atan2(dy, dx);
  const cos = (upper * upper + d * d - lower * lower) / (2 * upper * Math.max(d, 1e-3));
  const bend = Math.acos(Math.max(-1, Math.min(1, cos)));
  const a = forward ? base - bend : base + bend;
  return { x: hx + upper * Math.cos(a), y: hy + upper * Math.sin(a) };
}
