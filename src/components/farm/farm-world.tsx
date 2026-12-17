"use client";

import { useEffect, useRef, useState } from "react";
import { DoorOpen } from "lucide-react";
import { animalById, cropById } from "@/content/farm";
import { SKY_WORDS } from "@/content/farm-talk";
import { canDeliver, growth, penStage, plotStage, type FarmState, type Look } from "@/lib/farm";
import { NIGHT, darkness, phaseAt, skyWord, weatherAt } from "@/lib/farm-sky";
import {
  BARN,
  BARN_DOOR_OUT,
  BOARD,
  DECOR_SPOTS,
  HOME,
  NPC_ENTRY,
  NPC_SPEED,
  NPC_SPOTS,
  ROOM,
  ROOM_DOOR,
  ROOM_START,
  SHELF_ITEMS,
  SHOP,
  SPEED,
  START,
  WORLD_H,
  WORLD_W,
  atRoomDoor,
  findPath,
  moveFeet,
  nearest,
  npcObject,
  objectAt,
  penRect,
  plotRect,
  roomObjects,
  roomWalls,
  shelfRect,
  solids,
  worldObjects,
  type Target,
  type WorldObject,
} from "@/lib/farm-world";
import {
  INK,
  drawBarn,
  drawBarnRoom,
  drawBoard,
  drawBubble,
  drawCloudShadows,
  drawCount,
  drawDarkness,
  drawFog,
  drawRain,
  drawFarmhouse,
  drawGround,
  drawHome,
  drawPen,
  drawPlot,
  drawPond,
  drawRainbow,
  drawShop,
  drawWindmill,
  farmerSprites,
  fillPx,
  sprites,
  type Facing,
} from "./pixel-art";

export interface TargetInfo { title: string; action: string | null }

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};
const same = (a: Target | null, b: Target | null) => a?.kind === b?.kind && a?.i === b?.i;
/** the zoom for a scene: the farm's, or as big as the barn's room fits (up to 4×) */
const zoomFor = (inBarn: boolean, v: { cssW: number; cssH: number; scale: number }) =>
  inBarn ? Math.max(2, Math.min(4, Math.floor(Math.min(v.cssW / ROOM.w, v.cssH / ROOM.h)))) : v.scale;
type Scene = "farm" | "barn";
/** a customer on the map, for the order with this id */
interface Walker { slot: number; x: number; y: number; look: Look; leaving: boolean; facing: Facing; walk: number; moving: boolean }
/** each customer dresses their own way, the same every visit */
const lookFor = (template: number): Look => ({ skin: template % 4, hair: (template * 5 + 1) % 6, shirt: (template * 3 + 2) % 8, pants: (template + 1) % 5 });
const FADE_MS = 360;

/**
 * The farm as a 2D pixel-art map with the farmer walking on it: arrow keys or WASD to walk and E (or Space)
 * to use what is in reach, or a tap to walk somewhere and use what was tapped. The action bar below says what
 * is in reach and has the same action as a button, so the map works without a keyboard or pointer too.
 * Using the barn walks inside it: a room with every good on its shelf, and a door back out. Each order's
 * customer walks in and waits on the path to be talked to, and the sky follows the learner's clock.
 */
export function FarmWorld({
  farm,
  now,
  onAct,
  describe,
  onNear,
}: {
  farm: FarmState;
  now: number;
  onAct: (t: Target) => void;
  describe: (t: Target) => TargetInfo;
  /** told whenever what is in reach changes */
  onNear?: (t: Target | null) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState<Target | null>(null);
  const [view, setView] = useState({ cssW: 0, cssH: 0, scale: 2 });
  // fit the map to its box: whole-number zoom, at least 2×; a narrow screen follows the farmer instead
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const fit = () => {
      const cssW = el.clientWidth;
      const scale = Math.max(2, Math.min(3, Math.floor(cssW / WORLD_W)));
      // on a phone keep the map about square, so the action bar below it stays on screen
      const maxH = Math.max(220, Math.floor(cssW < 640 ? Math.min(cssW * 1.05, window.innerHeight * 0.5) : window.innerHeight * 0.62));
      setView({ cssW, cssH: Math.min(WORLD_H * scale, maxH), scale });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  const player = useRef({ x: START.x, y: START.y, facing: "down" as Facing, walk: 0, moving: false });
  const keys = useRef(new Set<string>());
  /** a tap's walk: the corners of the way there, and the thing to use on arrival */
  const goal = useRef<{ way: { x: number; y: number }[]; obj: WorldObject | null; stuck: number } | null>(null);
  const tapMark = useRef<{ x: number; y: number; t: number } | null>(null);
  const nearRef = useRef<Target | null>(null);
  const camera = useRef({ x: 0, y: 0 });
  const crowd = useRef(new Map<string, Walker>());
  /** what can be used in the scene as it was last drawn, for a tap to find */
  const objectsRef = useRef<WorldObject[]>([]);

  const [scene, setScene] = useState<Scene>("farm");
  const sceneRef = useRef<Scene>("farm");
  const fade = useRef(-Infinity);

  /** walks into the barn or back out, with a short fade */
  const moveTo = (to: Scene) => {
    const p = player.current;
    sceneRef.current = to;
    setScene(to);
    goal.current = null;
    const at = to === "barn" ? ROOM_START : BARN_DOOR_OUT;
    p.x = at.x;
    p.y = at.y;
    p.facing = to === "barn" ? "up" : "down";
    p.moving = false;
    fade.current = performance.now();
    nearRef.current = null;
    setNear(null);
  };
  /** using something: the barn and its door move between the scenes, the rest is the game's */
  const use = (t: Target) => {
    if (t.kind === "barn") moveTo("barn");
    else if (t.kind === "door") moveTo("farm");
    else onAct(t);
  };

  // what the drawing loop reads each frame, without restarting it
  const live = useRef({ farm, now, use, onNear });
  useEffect(() => {
    live.current = { farm, now, use, onNear };
  });


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !view.cssW) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(view.cssW * dpr);
    canvas.height = Math.round(view.cssH * dpr);
    const ctx = canvas.getContext("2d")!;
    const art = sprites();
    const ground = drawGround(WORLD_W, WORLD_H);
    const walls = solids();
    const room = drawBarnRoom(ROOM.w, ROOM.h, SHELF_ITEMS.map((_, i) => shelfRect(i)), ROOM_DOOR);
    const roomObjs = roomObjects();
    const roomWallList = roomWalls();
    let lookKey = "";
    let farmer = farmerSprites(live.current.farm.look);
    const walkerArt = new Map<string, ReturnType<typeof farmerSprites>>();
    const shade = document.createElement("canvas");
    let seeded = false;
    let raf = 0;
    let last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const { farm: f, now: clock } = live.current;
      const key = JSON.stringify(f.look);
      if (key !== lookKey) {
        lookKey = key;
        farmer = farmerSprites(f.look);
      }
      const inBarn = sceneRef.current === "barn";
      const size = inBarn ? ROOM : { w: WORLD_W, h: WORLD_H };
      const zoom = zoomFor(inBarn, view);
      const viewW = view.cssW / zoom;
      const viewH = view.cssH / zoom;
      const p = player.current;

      // ---- customers: one walks in for each new order, waits on the path, and walks off once it is done
      const walkers = crowd.current;
      f.slots.forEach((s, slot) => {
        if (!s.order || walkers.has(s.order.id)) return;
        // the customers already waiting when the page opens are standing in their places
        const at = seeded ? NPC_ENTRY[slot] : NPC_SPOTS[slot];
        walkers.set(s.order.id, { slot, x: at.x, y: at.y, look: lookFor(s.order.template), leaving: false, facing: "down", walk: 0, moving: false });
      });
      seeded = true;
      for (const [id, c] of walkers) {
        if (!c.leaving && f.slots[c.slot]?.order?.id !== id) c.leaving = true;
        const to = c.leaving ? NPC_ENTRY[c.slot] : NPC_SPOTS[c.slot];
        const wx = to.x - c.x;
        const wy = to.y - c.y;
        const d = Math.hypot(wx, wy);
        c.moving = d > 0.5;
        if (c.moving) {
          const step = Math.min(NPC_SPEED * dt, d);
          c.x += (wx / d) * step;
          c.y += (wy / d) * step;
          c.walk += dt;
          c.facing = Math.abs(wx) > Math.abs(wy) ? (wx > 0 ? "right" : "left") : wy > 0 ? "down" : "up";
        } else if (c.leaving) walkers.delete(id);
        // waiting: turn to the farmer when they come close
        else c.facing = !inBarn && Math.hypot(p.x - c.x, p.y - c.y) < 40 ? (p.x < c.x ? "left" : "right") : "down";
      }
      const objects = inBarn
        ? roomObjs
        : [...worldObjects(f), ...[...walkers.values()].filter((c) => !c.leaving && !c.moving).map((c) => npcObject(c.slot, c.x, c.y))];
      objectsRef.current = objects;

      // ---- move: keys first, else towards a tapped goal
      let dx = 0;
      let dy = 0;
      for (const k of keys.current) {
        const v = KEYS[k];
        if (v) {
          dx += v[0];
          dy += v[1];
        }
      }
      if (dx || dy) goal.current = null;
      else if (goal.current) {
        const g = goal.current;
        while (g.way.length > 1 && Math.hypot(g.way[0].x - p.x, g.way[0].y - p.y) < 1) g.way.shift();
        const next = g.way[0];
        const arrived = g.way.length === 1 && Math.hypot(next.x - p.x, next.y - p.y) < 1;
        const reached = g.obj ? same(nearest(objects, p.x, p.y), g.obj) : arrived;
        if (arrived && !reached) goal.current = null; // at the end of the way, and still out of reach
        else if (reached) {
          goal.current = null;
          if (g.obj) live.current.use({ kind: g.obj.kind, i: g.obj.i });
          // walking into or out of the barn: start the next frame in the new scene
          if (sceneRef.current !== (inBarn ? "barn" : "farm")) {
            raf = requestAnimationFrame(frame);
            return;
          }
        } else {
          dx = next.x - p.x;
          dy = next.y - p.y;
        }
      }
      const len = Math.hypot(dx, dy);
      p.moving = len > 0;
      if (len > 0) {
        // keys walk at full speed (diagonals too); a goal is never overshot
        const dist = goal.current ? Math.min(SPEED * dt, len) : SPEED * dt;
        const sx = (dx / len) * dist;
        const sy = (dy / len) * dist;
        const moved = moveFeet(p.x, p.y, sx, sy, inBarn ? roomWallList : walls, size);
        if (goal.current) {
          // walking into a wall for a while gives up the goal
          goal.current.stuck = moved.x === p.x && moved.y === p.y ? goal.current.stuck + dt : 0;
          if (goal.current.stuck > 0.4) goal.current = null;
        }
        p.x = moved.x;
        p.y = moved.y;
        p.walk += dt;
        p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
        // stepping onto the barn's door mat walks out
        if (inBarn && dy > 0 && atRoomDoor(p.x, p.y)) {
          live.current.use({ kind: "door", i: 0 });
          raf = requestAnimationFrame(frame);
          return;
        }
      }

      // ---- camera follows the farmer, kept inside the map
      const cam = camera.current;
      cam.x = Math.round(Math.min(Math.max(0, p.x - viewW / 2), Math.max(0, size.w - viewW)));
      cam.y = Math.round(Math.min(Math.max(0, p.y - 10 - viewH / 2), Math.max(0, size.h - viewH)));
      const offX = viewW > size.w ? Math.round((viewW - size.w) / 2) : 0;
      const offY = viewH > size.h ? Math.round((viewH - size.h) / 2) : 0;
      // the scene's view, with the fade of walking in or out on top
      const blink = Math.floor(t / 500) % 2 === 0;
      const sinceFade = t - fade.current;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = inBarn ? "#3b2a20" : "#86cf62";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const s = zoom * dpr;
      ctx.setTransform(s, 0, 0, s, Math.round((offX - cam.x) * s), Math.round((offY - cam.y) * s));
      ctx.imageSmoothingEnabled = false;
      const n = nearest(objects, p.x, p.y);
      const nt = n ? { kind: n.kind, i: n.i } : null;
      if (!same(nt, nearRef.current)) {
        nearRef.current = nt;
        setNear(nt);
        live.current.onNear?.(nt);
      }
      const dark = darkness(new Date(clock));
      const weather = weatherAt(clock);
      /** a light at a point of the scene, in device pixels for drawDarkness */
      const light = (x: number, y: number, r: number) => ({ x: (x - cam.x + offX) * s, y: (y - cam.y + offY) * s, r: r * s });
      const drawFarmer = () => {
        const frames = farmer[p.facing];
        const fimg = p.moving ? frames[Math.floor(p.walk * 9) % 4] : frames[0];
        ctx.globalAlpha = 0.25;
        fillPx(ctx, INK, Math.round(p.x - 6), Math.round(p.y - 2), 12, 3);
        ctx.globalAlpha = 1;
        ctx.drawImage(fimg, Math.round(p.x - fimg.width / 2), Math.round(p.y - fimg.height + 1));
      };
      const highlight = () => {
        if (!n) return;
        const r = n.rect;
        ctx.strokeStyle = blink ? "#ffd23f" : "#ffffff";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5);
        ctx.setLineDash([]);
      };
      const fadeOver = () => {
        if (sinceFade >= FADE_MS) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1 - sinceFade / FADE_MS;
        ctx.fillStyle = INK;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
      };

      if (inBarn) {
        ctx.drawImage(room, 0, 0);
        // the goods: up to three on each shelf, a faint one when there are none, and a tag with the count
        const layers: { y: number; draw: () => void }[] = [];
        SHELF_ITEMS.forEach((id, i) => {
          const r = shelfRect(i);
          const img = art.crops[id] ?? art.icons[id];
          if (!img) return;
          const count = f.barn[id] ?? 0;
          const wall = i < 6;
          const base = wall ? r.y + r.h - 4 : r.y + r.h - 12;
          const cx = r.x + r.w / 2;
          layers.push({
            y: wall ? r.y + r.h : r.y + r.h,
            draw: () => {
              const shown = count === 0 ? [0] : count === 1 ? [0] : count === 2 ? [-4, 4] : [-6, 6, 0];
              ctx.globalAlpha = count === 0 ? 0.3 : 1;
              for (const ox of shown) ctx.drawImage(img, Math.round(cx + ox - img.width / 2), base - img.height + (shown.length === 3 && ox === 0 ? 1 : 0));
              ctx.globalAlpha = 1;
              drawCount(ctx, cx, wall ? base + 5 : base + 4, count);
            },
          });
        });
        layers.push({ y: p.y, draw: drawFarmer });
        layers.sort((a, b) => a.y - b.y).forEach((it) => it.draw());
        // the barn at night: lamplight round the farmer and moonlight at the window
        if (dark > 0) drawDarkness(ctx, shade, dark * 0.7, [light(p.x, p.y - 10, 50), light(ROOM.w / 2, 18, 26)]);
        ctx.setTransform(s, 0, 0, s, Math.round((offX - cam.x) * s), Math.round((offY - cam.y) * s));
        highlight();
        fadeOver();
        raf = requestAnimationFrame(frame);
        return;
      }

      ctx.drawImage(ground, 0, 0);
      if (f.decor.includes("rainbow")) drawRainbow(ctx, WORLD_W);
      if (f.decor.includes("pond")) drawPond(ctx, DECOR_SPOTS.pond.x, DECOR_SPOTS.pond.y, t);

      const bob = Math.round(Math.sin(t / 220) * 1.5);

      // ---- plots and what grows in them
      f.plots.forEach((plot, i) => {
        const r = plotRect(i);
        const stage = plotStage(plot, clock);
        drawPlot(ctx, r, stage === "growing" && plot.watered);
        if (stage === "empty") return;
        const crop = cropById(plot.crop!)!;
        const img = stage === "ready" ? art.crops[crop.id] : growth(plot, clock) < 0.5 ? art.sproutA : art.sproutB;
        for (const [cx, cy] of [
          [0, 0],
          [16, 0],
          [0, 16],
          [16, 16],
        ])
          ctx.drawImage(img, Math.round(r.x + cx + 8 - img.width / 2), r.y + cy + 15 - img.height);
        if (stage === "growing") {
          const g = growth(plot, clock);
          fillPx(ctx, INK, r.x + 2, r.y - 6, r.w - 4, 4);
          fillPx(ctx, "#ffffff", r.x + 3, r.y - 5, r.w - 6, 2);
          fillPx(ctx, plot.watered ? "#3e8fe0" : "#3fae5c", r.x + 3, r.y - 5, Math.round((r.w - 6) * g), 2);
          if (!plot.watered && blink) ctx.drawImage(art.icons.drop, r.x + r.w - 6, r.y - 2);
        } else drawBubble(ctx, r.x + r.w / 2, r.y + 2 + bob, art.icons.bang);
      });

      // ---- pens and animals
      f.pens.forEach((pen, i) => {
        const r = penRect(i);
        drawPen(ctx, r);
        if (!pen.animal) {
          fillPx(ctx, "rgba(31,27,46,0.25)", r.x + r.w / 2 - 1, r.y + 10, 2, 12);
          fillPx(ctx, "rgba(31,27,46,0.25)", r.x + r.w / 2 - 6, r.y + 15, 12, 2);
          return;
        }
        const a = animalById(pen.animal)!;
        const stage = penStage(pen, clock);
        const facing = Math.floor(t / 2600 + i) % 2 ? "left" : "right";
        const img = art.animals[a.id][facing];
        const hop = stage === "producing" ? Math.round(Math.abs(Math.sin(t / 300 + i)) * -1) : 0;
        ctx.drawImage(img, Math.round(r.x + r.w / 2 - img.width / 2), r.y + r.h - 4 - img.height + hop);
        const top = r.y + r.h - 4 - img.height;
        if (stage === "hungry") drawBubble(ctx, r.x + r.w / 2, top + bob, art.crops[a.eats]);
        if (stage === "ready") drawBubble(ctx, r.x + r.w / 2, top + bob, art.icons[a.gives]);
        if (stage === "producing") {
          const left = (pen.readyAt! - clock) / (a.produceMinutes * 60_000);
          fillPx(ctx, INK, r.x + 6, r.y + 3, r.w - 12, 4);
          fillPx(ctx, "#ffffff", r.x + 7, r.y + 4, r.w - 14, 2);
          fillPx(ctx, "#f28a2e", r.x + 7, r.y + 4, Math.round((r.w - 14) * (1 - left)), 2);
        }
      });

      // ---- buildings, decorations and the farmer, back to front
      const notes = f.slots.filter((x) => x.order).length;
      const items: { y: number; draw: () => void }[] = [
        { y: HOME.y + HOME.h, draw: () => drawHome(ctx, HOME) },
        { y: BARN.y + BARN.h, draw: () => drawBarn(ctx, BARN) },
        { y: SHOP.y + SHOP.h, draw: () => drawShop(ctx, SHOP) },
        { y: BOARD.y + BOARD.h, draw: () => drawBoard(ctx, BOARD, notes) },
      ];
      for (const id of f.decor) {
        const spot = DECOR_SPOTS[id];
        if (!spot) continue;
        if (id === "windmill") items.push({ y: spot.y + 42, draw: () => drawWindmill(ctx, spot.x, spot.y, t) });
        else if (id === "house") items.push({ y: spot.y + 34, draw: () => drawFarmhouse(ctx, spot.x, spot.y) });
        else if (art.decor[id]) {
          const img = art.decor[id];
          const wag = id === "dog" && Math.floor(t / 400) % 2 ? 1 : 0;
          items.push({ y: spot.y + img.height, draw: () => ctx.drawImage(img, spot.x, spot.y - wag) });
        }
      }
      items.push({ y: p.y, draw: drawFarmer });
      for (const c of walkers.values()) {
        const key = JSON.stringify(c.look);
        let frames = walkerArt.get(key);
        if (!frames) {
          frames = farmerSprites(c.look);
          walkerArt.set(key, frames);
        }
        const img = c.moving ? frames[c.facing][Math.floor(c.walk * 8) % 4] : frames[c.facing][0];
        const order = f.slots[c.slot]?.order;
        items.push({
          y: c.y,
          draw: () => {
            ctx.globalAlpha = 0.25;
            fillPx(ctx, INK, Math.round(c.x - 6), Math.round(c.y - 2), 12, 3);
            ctx.globalAlpha = 1;
            ctx.drawImage(img, Math.round(c.x - img.width / 2), Math.round(c.y - img.height + 1));
            // waiting to talk, or their order is ready in the barn
            if (!c.leaving && !c.moving && order) drawBubble(ctx, Math.round(c.x), Math.round(c.y - img.height - 1 + bob), canDeliver(f, c.slot) ? art.icons.ready : art.icons.chat);
          },
        });
      }
      // lit windows once the light goes
      if (dark > 0.08)
        items.push({
          y: WORLD_H + 1,
          draw: () => {
            ctx.globalAlpha = Math.min(1, dark / NIGHT);
            for (const [x, y, w, h] of [
              [HOME.x + 11, HOME.y + 37, 3, 5],
              [HOME.x + 15, HOME.y + 37, 3, 5],
              [HOME.x + HOME.w - 17, HOME.y + 37, 3, 5],
              [HOME.x + HOME.w - 13, HOME.y + 37, 3, 5],
              [BARN.x + BARN.w / 2 - 5, BARN.y + 13, 10, 8],
            ])
              fillPx(ctx, "#ffd76a", x, y, w, h);
            ctx.globalAlpha = 1;
          },
        });
      items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

      // ---- the sky: cloud shadows, rain or fog, the evening's glow and the night
      if (weather === "cloudy" || weather === "rainy") drawCloudShadows(ctx, WORLD_W, WORLD_H, t, weather === "rainy" ? 0.12 : 0.08);
      ctx.setTransform(s, 0, 0, s, 0, 0);
      if (weather === "rainy") drawRain(ctx, viewW, viewH, t);
      if (weather === "foggy") drawFog(ctx, viewW, viewH, t);
      if (dark > 0 && dark < NIGHT) {
        ctx.fillStyle = `rgba(255,130,60,${0.14 * (1 - Math.abs(dark / NIGHT - 0.5) * 2)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      if (dark > 0) {
        const lights = [
          light(p.x, p.y - 10, 46),
          light(HOME.x + 15, HOME.y + 40, 20),
          light(HOME.x + HOME.w - 15, HOME.y + 40, 20),
          light(BARN.x + BARN.w / 2, BARN.y + 17, 18),
          light(SHOP.x + SHOP.w / 2, SHOP.y + 28, 30),
          ...[...walkers.values()].map((c) => light(c.x, c.y - 10, 22)),
        ];
        drawDarkness(ctx, shade, dark, lights);
      }
      ctx.setTransform(s, 0, 0, s, Math.round((offX - cam.x) * s), Math.round((offY - cam.y) * s));

      // ---- what is in reach, and where a tap is leading
      highlight();
      const tm = tapMark.current;
      if (tm && t - tm.t < 600 && goal.current) {
        const k = (t - tm.t) / 600;
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.ellipse(tm.x, tm.y, 3 + k * 5, 2 + k * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      fadeOver();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const size = sceneRef.current === "barn" ? ROOM : { w: WORLD_W, h: WORLD_H };
    const zoom = zoomFor(sceneRef.current === "barn", view);
    const viewW = view.cssW / zoom;
    const viewH = view.cssH / zoom;
    const offX = viewW > size.w ? Math.round((viewW - size.w) / 2) : 0;
    const offY = viewH > size.h ? Math.round((viewH - size.h) / 2) : 0;
    return { x: (clientX - rect.left) / zoom - offX + camera.current.x, y: (clientY - rect.top) / zoom - offY + camera.current.y };
  };

  const info = near ? describe(near) : null;
  const inBarn = scene === "barn";
  const phaseId = phaseAt(new Date(now));
  const weather = SKY_WORDS[skyWord(weatherAt(now), phaseId)];
  const phase = SKY_WORDS[phaseId];

  return (
    <div>
      <div ref={wrapRef} className={`relative overflow-hidden rounded-[1.25rem] border-[2.5px] border-ink shadow-[0_6px_0_0_var(--color-ink)] ${inBarn ? "bg-[#3b2a20]" : "bg-[#86cf62]"}`}>
        {!inBarn && (
        <p
          className="absolute right-2 top-2 z-10 rounded-full border-2 border-ink bg-card/90 px-3 py-1 text-xs font-bold sm:text-sm"
          title={`${weather.vi}, ${phase.vi}`}
        >
          <span aria-hidden>{weather.emoji}</span> <span lang="en">{weather.en}</span>
          <span className="hidden sm:inline">
            {" "}
            · <span lang="en">{phase.en}</span>
          </span>
          <span className="sr-only">
            {" "}
            ({weather.vi}, {phase.vi})
          </span>
        </p>
        )}
        {inBarn && (
          <div className="absolute left-2 top-2 z-10 flex items-center gap-2">
            <span className="rounded-full border-2 border-ink bg-card px-3 py-1 text-sm font-bold">🏚️ Trong nhà kho</span>
            <button type="button" onClick={() => moveTo("farm")} className="flex min-h-9 items-center gap-1.5 rounded-full border-2 border-ink bg-sun px-3 text-sm font-bold">
              <DoorOpen className="size-4" aria-hidden /> Ra ngoài
            </button>
          </div>
        )}
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="application"
          aria-label={
            inBarn
              ? "Bên trong nhà kho. Phím mũi tên hoặc W A S D để đi tới từng kệ hàng, E để nghe tên món hàng, Esc hoặc đi ra cửa để về nông trại."
              : "Bản đồ nông trại. Phím mũi tên hoặc W A S D để đi, E hoặc phím cách để làm việc với thứ ở gần. Thanh bên dưới cho biết bạn đang đứng gần gì."
          }
          style={{ width: "100%", height: view.cssH || 360, imageRendering: "pixelated", touchAction: "manipulation" }}
          className="block cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-sun"
          onPointerDown={(e) => {
            canvasRef.current?.focus({ preventScroll: true });
            const w = toWorld(e.clientX, e.clientY);
            const inside = sceneRef.current === "barn";
            const obj = objectAt(objectsRef.current, w.x, w.y);
            const to = obj ? obj.spot : w;
            const way = findPath(player.current, to, inside ? roomWalls() : solids(), inside ? ROOM : { w: WORLD_W, h: WORLD_H });
            goal.current = { way: way ?? [to], obj, stuck: 0 };
            tapMark.current = { x: w.x, y: w.y, t: performance.now() };
          }}
          onKeyDown={(e) => {
            const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            if (KEYS[k]) {
              e.preventDefault();
              keys.current.add(k);
            } else if (k === "e" || k === " " || k === "Enter") {
              e.preventDefault();
              if (nearRef.current && !e.repeat) use(nearRef.current);
            } else if (k === "Escape" && sceneRef.current === "barn") {
              e.preventDefault();
              moveTo("farm");
            }
          }}
          onKeyUp={(e) => keys.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)}
          onBlur={() => keys.current.clear()}
        />
      </div>
      <div className="mt-3 flex min-h-14 flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-card px-4 py-2.5" role="status" aria-live="polite">
        {info ? (
          <>
            <p className="min-w-0 flex-1 font-semibold">{info.title}</p>
            {info.action && near && (
              <button type="button" onClick={() => use(near)} className="btn btn-primary min-h-10 px-4 py-1.5 text-sm">
                {info.action}
                <kbd className="ml-1 hidden rounded border border-ink/40 bg-card/60 px-1 text-xs font-bold text-ink sm:inline">E</kbd>
              </button>
            )}
          </>
        ) : inBarn ? (
          <p className="text-sm text-ink-soft">
            Đi tới từng kệ để xem trong kho có gì và nghe tên tiếng Anh của món hàng. Đi xuống tấm thảm đỏ ở cửa để ra ngoài.
          </p>
        ) : (
          <p className="text-sm text-ink-soft">
            Đi tới ô đất, chuồng, bảng đơn hàng, nhà kho hoặc cửa hàng để làm việc. <span className="hidden sm:inline">Máy tính: bấm vào bản đồ rồi dùng phím mũi tên hoặc WASD, phím E để làm.</span>{" "}
            Điện thoại: chạm vào nơi muốn đến.
          </p>
        )}
      </div>
    </div>
  );
}
