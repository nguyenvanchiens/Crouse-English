/**
 * The race track: the drawn picture (stand and crowd, six sand lanes, stalls, the chequered line) with the drawn
 * runners in four running frames once they have loaded, and until then the same drawn in code, the runners in two
 * frames. Everything is in track pixels (TRACK_W by TRACK_H), scaled up by the caller.
 */
import { RUNNERS } from "@/content/race";
import { INK, drawShadow, makeSprite } from "./pixel-art";
import { RACE_SHEETS } from "./race-sheets";

export const TRACK_W = 320;
export const TRACK_H = 180;
export const LANE_Y0 = 58;
export const LANE_H = 18;
export const START_X = 30;
export const FINISH_X = 298;
/** each lane's colours: its stall number and the cloth on its runner */
export const LANE_COLOURS = ["#e0453a", "#4a90ff", "#f0cf5c", "#3c9a3a", "#8a5cc4", "#f28a2e"];

const PAL: Record<string, string> = {
  x: "#ffffff",
  z: "#c9ccd6",
  Z: "#9a9eab",
  k: INK,
  p: "#c9a27a",
  q: "#9c7a58",
  n: "#b77a45",
  N: "#7a4a22",
  i: "#f4a3b4",
  I: "#d9788c",
  y: "#ffd23f",
  o: "#f28a2e",
  L: "#3c7a3a",
  M: "#7cc45a",
  g: "#a6d86e",
};

/** the runners facing right, two frames each: legs out, legs in */
const RUNNER_ART: Record<string, [string[], string[]]> = {
  rabbit: [
    ["..........qp..", ".........qpp..", ".........pp...", "..x.....pppp..", ".xxpppppppkpi.", "..ppppppppppp.", "..pppppppppp..", ".pp........pp.", "p............p"],
    ["..........qp..", ".........qpp..", ".........pp...", "..x.....pppp..", ".xxpppppppkpi.", "..ppppppppppp.", "...pppppppppp.", "....pp...pp...", "....p.....p..."],
  ],
  dog: [
    ["..........NN..", ".........nnnn.", "N........nnkn.", ".N.......nnnnk", "..nnnnnnnnnnn.", "..nnnnnnnnnn..", "..nnnnnnnnnn..", ".nn........nn.", "n............n"],
    ["..........NN..", ".........nnnn.", ".N.......nnkn.", "..N......nnnnk", "..nnnnnnnnnnn.", "..nnnnnnnnnn..", "..nnnnnnnnnn..", "...nn....nn...", "...n......n..."],
  ],
  goat: [
    ["..........ZZ..", ".........Z.x..", "..........xxx.", "x........xxkxx", ".xxxxxxxxxxxx.", "..xxxxxxxxxz..", "..xxxxxxxxx...", ".xx.......xx..", "x...........x."],
    ["..........ZZ..", ".........Z.x..", "..........xxx.", "x........xxkxx", ".xxxxxxxxxxxx.", "..xxxxxxxxxz..", "..xxxxxxxxx...", "...xx...xx....", "...x.....x...."],
  ],
  pig: [
    ["..............", "..........i...", "......iiiiiii.", ".i...iiiiiikii", "i.iiiiiiiiiiII", "..iiiiiiiiiiII", "..iiiiiiiiiii.", ".ii.......ii..", "i...........i."],
    ["..............", "..........i...", "......iiiiiii.", "..i..iiiiiikii", ".i.iiiiiiiiiII", "..iiiiiiiiiiII", "..iiiiiiiiiii.", "...ii....ii...", "...i......i..."],
  ],
  duck: [
    ["..........yy..", ".........yyky.", ".........yyyoo", "y........yy...", "yy..yyyyyyy...", ".yyyyyyyyyy...", "..yyyyyyyy....", "...o.....o....", "..oo....oo...."],
    ["..........yy..", ".........yyky.", ".........yyyoo", "y........yy...", "yy..yyyyyyy...", ".yyyyyyyyyy...", "..yyyyyyyy....", ".....o.o......", "....oo.oo....."],
  ],
  tortoise: [
    ["..............", "..............", "....LLLLL.....", "...LgLgLgL....", "..LLLLLLLLL.MM", "..LgLgLgLgLMMk", "..LLLLLLLLLLMM", "..M..M...M.M..", ".M..........M."],
    ["..............", "..............", "....LLLLL.....", "...LgLgLgL....", "..LLLLLLLLL.MM", "..LgLgLgLgLMMk", "..LLLLLLLLLLMM", "...M.M....MM..", "...M.M....M..."],
  ],
};

let made: Record<string, HTMLCanvasElement[]> | null = null;
/** the runners' frames, by runner id */
export function runnerSprites(): Record<string, HTMLCanvasElement[]> {
  if (made) return made;
  made = Object.fromEntries(RUNNERS.map((r) => [r.id, RUNNER_ART[r.id].map((rows) => makeSprite(rows, PAL))]));
  return made;
}

const px = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

let still: HTMLCanvasElement | null = null;
/** what never moves on the track drawn in code: the stand, the rails, the lanes, the line (drawn once) */
function stillTrack(): HTMLCanvasElement {
  if (still) return still;
  const c = document.createElement("canvas");
  c.width = TRACK_W;
  c.height = TRACK_H;
  const ctx = c.getContext("2d")!;
  // grass all round
  px(ctx, "#86cf62", 0, 0, TRACK_W, TRACK_H);
  // the stand: a wooden wall, three rows of benches, a striped awning
  px(ctx, "#8a5a32", 0, 6, TRACK_W, 42);
  for (let row = 0; row < 3; row++) {
    px(ctx, "#b77a45", 0, 18 + row * 10, TRACK_W, 3);
    px(ctx, INK, 0, 21 + row * 10, TRACK_W, 1);
  }
  px(ctx, INK, 0, 47, TRACK_W, 1);
  for (let x = 0; x < TRACK_W; x += 10) {
    px(ctx, INK, x, 0, 10, 8);
    px(ctx, (x / 10) % 2 ? "#ffffff" : "#e0453a", x + (x ? 0 : 0), 0, 10, 7);
    px(ctx, INK, x + 4, 7, 2, 2);
  }
  // the rails above and below the lanes
  const rail = (y: number) => {
    px(ctx, INK, 0, y - 1, TRACK_W, 5);
    px(ctx, "#ffffff", 0, y, TRACK_W, 1);
    px(ctx, "#ffffff", 0, y + 2, TRACK_W, 1);
    for (let x = 4; x < TRACK_W; x += 16) {
      px(ctx, INK, x - 1, y - 2, 4, 7);
      px(ctx, "#ffffff", x, y - 1, 2, 5);
    }
  };
  const lanesBottom = LANE_Y0 + LANE_H * RUNNERS.length;
  // the sand of the lanes, a little darker in every other one
  for (let k = 0; k < RUNNERS.length; k++) {
    const y = LANE_Y0 + k * LANE_H;
    px(ctx, k % 2 ? "#e2b66e" : "#e9c27a", 0, y, TRACK_W, LANE_H);
    // hoof marks scattered in the sand
    for (let m = 0; m < 14; m++) px(ctx, "#d1a45e", (m * 53 + k * 29) % TRACK_W, y + 4 + ((m * 7 + k * 5) % (LANE_H - 7)), 2, 1);
    if (k) for (let x = 0; x < TRACK_W; x += 8) px(ctx, "#fff6e0", x, y, 4, 1);
  }
  rail(LANE_Y0 - 5);
  rail(lanesBottom + 2);
  // the chequered line across all the lanes
  for (let y = LANE_Y0; y < lanesBottom; y += 3)
    for (let j = 0; j < 2; j++) px(ctx, ((y - LANE_Y0) / 3 + j) % 2 ? INK : "#ffffff", FINISH_X + j * 3, y, 3, 3);
  // the post at the line, with its banner over the lanes
  px(ctx, INK, FINISH_X - 2, LANE_Y0 - 22, 3, 20);
  px(ctx, "#ffffff", FINISH_X - 1, LANE_Y0 - 21, 1, 18);
  px(ctx, INK, FINISH_X + 7, LANE_Y0 - 22, 3, 20);
  px(ctx, "#ffffff", FINISH_X + 8, LANE_Y0 - 21, 1, 18);
  px(ctx, INK, FINISH_X - 6, LANE_Y0 - 27, 20, 8);
  for (let k = 0; k < 6; k++) for (let j = 0; j < 2; j++) px(ctx, (k + j) % 2 ? INK : "#ffffff", FINISH_X - 5 + k * 3, LANE_Y0 - 26 + j * 3, 3, 3);
  // the start line, a white stripe before the stalls
  px(ctx, "#ffffff", START_X + 1, LANE_Y0, 2, lanesBottom - LANE_Y0);
  // grass tufts below
  for (let k = 0; k < 30; k++) px(ctx, "#5fae45", (k * 37) % TRACK_W, lanesBottom + 8 + ((k * 13) % 6), 2, 2);
  still = c;
  return c;
}

/* ---- the drawn art (public/farm, from art/farm-src by scripts/race-sprites.mjs): loaded when the track is first
 * opened; until then (or if it never loads) the track is drawn in code */

interface Drawn {
  track: HTMLImageElement;
  /** per runner, four running frames, two sprite pixels to a track pixel */
  runners: Record<string, HTMLCanvasElement[]>;
}
let drawn: Drawn | null = null;
let loading = false;
const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });
/** starts loading the drawn art (once a page) */
export function loadRaceArt() {
  if (loading || drawn) return;
  loading = true;
  Promise.all([loadImage("/farm/race-track.webp"), loadImage("/farm/race-runners.png")])
    .then(([track, sheet]) => {
      const { cw, ch, ids } = RACE_SHEETS.runners;
      const runners: Record<string, HTMLCanvasElement[]> = {};
      ids.forEach((id, r) => {
        runners[id] = [0, 1, 2, 3].map((c) => {
          const cell = document.createElement("canvas");
          cell.width = cw;
          cell.height = ch;
          cell.getContext("2d")!.drawImage(sheet, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
          return cell;
        });
      });
      drawn = { track, runners };
    })
    .catch(() => {
      // the track drawn in code it is
    });
}

/** where the lanes, the stalls' front and the line are, on the drawn track or the one drawn in code */
export interface TrackGeo {
  laneY0: number;
  laneH: number;
  startX: number;
  finishX: number;
  /** the drawn picture, kept smooth (the screen filled), or drawn in code (scaled by whole pixels) */
  smooth: boolean;
  /** how far past the line a runner's nose comes to a stop */
  stop: number;
}
const CODE_GEO: TrackGeo = { laneY0: LANE_Y0, laneH: LANE_H, startX: START_X, finishX: FINISH_X, stop: 8, smooth: false };
const T = RACE_SHEETS.track;
const DRAWN_GEO: TrackGeo = { laneY0: T.laneY0, laneH: T.laneH, startX: T.startX, finishX: T.finishX, stop: 13, smooth: true };
export const trackGeo = (): TrackGeo => (drawn ? DRAWN_GEO : CODE_GEO);

const CROWD = ["#e0453a", "#4a90ff", "#ffd23f", "#3c9a3a", "#ffffff", "#8a5cc4", "#f28a2e", "#f4a3b4"];
const SKIN = ["#f4c9a0", "#c98a5b", "#8a5a32", "#f0b98a"];

export interface TrackScene {
  /** ms, for the crowd and the flags */
  t: number;
  /** how excited the crowd is, 0 to 1 */
  cheer: number;
  /** the stalls' gates: shut before the start */
  open: boolean;
  /** where each lane's runner is: its nose's x in track pixels, and whether it is running */
  runners: { x: number; running: boolean }[];
  /** the lane the learner bet on, if any */
  pick: number | null;
  /** the places once the race is over, by lane (1 for the winner) */
  places: (number | null)[];
  /** confetti falling, when the learner won */
  confetti: boolean;
}

/** the crowd, drawn in code: heads on the benches that bob, more when they cheer */
function codeCrowd(ctx: CanvasRenderingContext2D, s: TrackScene) {
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 40; k++) {
      const x = k * 8 + (row % 2) * 4 + 1;
      const seed = (k * 7 + row * 13) % 17;
      const jump = s.cheer > 0 && Math.sin(s.t / (90 + seed * 6) + seed) > 1 - s.cheer * 1.6 ? -2 : 0;
      const y = 11 + row * 10 + jump;
      px(ctx, INK, x - 1, y - 1, 6, 8);
      px(ctx, SKIN[(k + row) % SKIN.length], x, y, 4, 3);
      px(ctx, CROWD[(k * 3 + row * 5) % CROWD.length], x, y + 3, 4, 3);
      if (jump && seed % 3 === 0) px(ctx, CROWD[(k + row) % CROWD.length], x + 1, y - 3, 2, 2);
    }
}

/** the stalls drawn in code: a box for each lane, its gate up once the race is on */
function codeStalls(ctx: CanvasRenderingContext2D, open: boolean) {
  RUNNERS.forEach((_, k) => {
    const y = LANE_Y0 + k * LANE_H;
    px(ctx, INK, 4, y + 1, START_X - 3, LANE_H - 1);
    px(ctx, "#9a9eab", 5, y + 2, START_X - 5, LANE_H - 3);
    px(ctx, LANE_COLOURS[k], 7, y + 4, 7, 9);
    px(ctx, "#ffffff", 9, y + 6, 3, 5);
    if (!open) {
      px(ctx, INK, START_X - 1, y + 1, 3, LANE_H - 1);
      px(ctx, "#ffffff", START_X, y + 2, 1, LANE_H - 3);
    }
  });
}

/** the drawn track: the picture kept smooth, and the crowd in each bay of the stand jumping as it cheers */
function drawnTrack(ctx: CanvasRenderingContext2D, d: Drawn, s: TrackScene) {
  const k = d.track.naturalWidth / TRACK_W;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(d.track, 0, 0, TRACK_W, TRACK_H);
  const [top, bottom] = T.crowd;
  for (let b = 0; b + 1 < T.bays.length; b++) {
    const jump = s.cheer > 0 && Math.sin(s.t / (120 + b * 23) + b * 2.1) > 1 - s.cheer * 1.5 ? 1 : 0;
    if (!jump) continue;
    const x0 = T.bays[b];
    const w = T.bays[b + 1] - x0;
    ctx.drawImage(d.track, x0 * k, top * k, w * k, (bottom - top) * k, x0, top - jump, w, bottom - top);
  }
  ctx.imageSmoothingEnabled = false;
}

/** One frame of the track. */
export function drawTrack(ctx: CanvasRenderingContext2D, s: TrackScene) {
  const d = drawn;
  const g = trackGeo();
  if (d) drawnTrack(ctx, d, s);
  else {
    ctx.drawImage(stillTrack(), 0, 0);
    codeCrowd(ctx, s);
    codeStalls(ctx, s.open);
  }
  // the lane bet on glows a little
  if (s.pick !== null) {
    ctx.fillStyle = "rgba(255,210,63,0.28)";
    ctx.fillRect(g.startX + 3, Math.round(g.laneY0 + s.pick * g.laneH) + 1, g.finishX - g.startX - 3, Math.round(g.laneH) - 1);
  }
  const art = runnerSprites();
  s.runners.forEach((r, k) => {
    const id = RUNNERS[k].id;
    const frames = d ? d.runners[id] : art[id];
    const frame = r.running ? Math.floor(s.t / (d ? 80 : 95) + k * 0.4) % frames.length : d ? 1 : 0;
    const img = frames[frame];
    const w = d ? img.width / 2 : img.width;
    const h = d ? img.height / 2 : img.height;
    const foot = Math.round(g.laneY0 + (k + 1) * g.laneH) - (d ? 2 : 3);
    const hop = !d && r.running && frame ? -1 : 0;
    const x = Math.round(r.x - w);
    const top = foot - h + 1 + hop;
    drawShadow(ctx, x + w / 2, foot + 1, w - 6);
    // dust kicked up behind a runner on the move
    if (r.running)
      for (let p = 0; p < 3; p++) {
        const age = (s.t / 140 + p / 3 + k * 0.3) % 1;
        ctx.fillStyle = `rgba(214,176,112,${0.75 * (1 - age)})`;
        ctx.fillRect(Math.round(x + (d ? 4 : -2) - age * 10), Math.round(foot - 2 - age * 4 - p), 2, 2);
      }
    ctx.drawImage(img, x, top, w, h);
    // drawn in code: the cloth in the lane's colour on its back
    if (!d) {
      px(ctx, INK, x + 4, top + 4, 5, 4);
      px(ctx, LANE_COLOURS[k], x + 5, top + 5, 3, 2);
    }
    // the learner's runner: an arrow over it
    if (s.pick === k) {
      const ay = top - 4 + Math.round(Math.sin(s.t / 160) * 1);
      const ax = x + Math.round(w / 2);
      px(ctx, INK, ax - 3, ay - 1, 7, 3);
      px(ctx, INK, ax - 2, ay + 2, 5, 1);
      px(ctx, INK, ax - 1, ay + 3, 3, 1);
      px(ctx, "#ffd23f", ax - 2, ay, 5, 1);
      px(ctx, "#ffd23f", ax - 1, ay + 1, 3, 1);
      px(ctx, "#ffd23f", ax, ay + 2, 1, 1);
    }
    // the first three places, on a ribbon just ahead of its nose
    const place = s.places[k];
    if (place && place <= 3) {
      const bx = Math.min(TRACK_W - 9, Math.round(r.x) + 2);
      const by = foot - 11;
      px(ctx, INK, bx - 1, by - 1, 9, 11);
      px(ctx, ["#ffd23f", "#d9dce4", "#d9925b"][place - 1], bx, by, 7, 9);
      const digit = [
        [".k.", "kk.", ".k.", ".k.", "kkk"],
        ["kk.", "..k", ".k.", "k..", "kkk"],
        ["kk.", "..k", ".k.", "..k", "kk."],
      ][place - 1];
      digit.forEach((row, j) => [...row].forEach((ch, i) => ch === "k" && px(ctx, INK, bx + 2 + i, by + 2 + j, 1, 1)));
    }
  });
  if (s.confetti)
    for (let k = 0; k < 60; k++) {
      const x = (k * 53 + Math.sin(s.t / 400 + k) * 8) % TRACK_W;
      const y = ((s.t / (14 + (k % 5) * 3) + k * 37) % (TRACK_H + 10)) - 6;
      px(ctx, CROWD[k % CROWD.length], Math.round(x), Math.round(y), 2, k % 3 ? 2 : 1);
    }
}
