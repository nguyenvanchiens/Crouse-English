"use client";

import { useEffect, useRef, useState } from "react";
import { animalById, cropById } from "@/content/farm";
import { growth, penStage, plotStage, type FarmState } from "@/lib/farm";
import {
  BARN,
  BOARD,
  DECOR_SPOTS,
  HOME,
  SHOP,
  SPEED,
  START,
  WORLD_H,
  WORLD_W,
  moveFeet,
  nearest,
  objectAt,
  penRect,
  plotRect,
  solids,
  worldObjects,
  type Target,
  type WorldObject,
} from "@/lib/farm-world";
import {
  INK,
  drawBarn,
  drawBoard,
  drawBubble,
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

/**
 * The farm as a 2D pixel-art map with the farmer walking on it: arrow keys or WASD to walk and E (or Space)
 * to use what is in reach, or a tap to walk somewhere and use what was tapped. The action bar below says what
 * is in reach and has the same action as a button, so the map works without a keyboard or pointer too.
 */
export function FarmWorld({ farm, now, onAct, describe }: { farm: FarmState; now: number; onAct: (t: Target) => void; describe: (t: Target) => TargetInfo }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState<Target | null>(null);
  const [view, setView] = useState({ cssW: 0, cssH: 0, scale: 2 });

  // what the drawing loop reads each frame, without restarting it
  const live = useRef({ farm, now, onAct });
  useEffect(() => {
    live.current = { farm, now, onAct };
  }, [farm, now, onAct]);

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
  const goal = useRef<{ x: number; y: number; obj: WorldObject | null; stuck: number } | null>(null);
  const tapMark = useRef<{ x: number; y: number; t: number } | null>(null);
  const nearRef = useRef<Target | null>(null);
  const camera = useRef({ x: 0, y: 0 });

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
    let lookKey = "";
    let farmer = farmerSprites(live.current.farm.look);
    let raf = 0;
    let last = performance.now();
    const viewW = view.cssW / view.scale;
    const viewH = view.cssH / view.scale;

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const { farm: f, now: clock } = live.current;
      const key = JSON.stringify(f.look);
      if (key !== lookKey) {
        lookKey = key;
        farmer = farmerSprites(f.look);
      }
      const objects = worldObjects(f);
      const p = player.current;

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
        const reached = g.obj ? same(nearest(objects, p.x, p.y), g.obj) : Math.hypot(g.x - p.x, g.y - p.y) < 2;
        if (reached) {
          goal.current = null;
          if (g.obj) live.current.onAct({ kind: g.obj.kind, i: g.obj.i });
        } else {
          dx = g.x - p.x;
          dy = g.y - p.y;
        }
      }
      const len = Math.hypot(dx, dy);
      p.moving = len > 0;
      if (len > 0) {
        // keys walk at full speed (diagonals too); a goal is never overshot
        const dist = goal.current ? Math.min(SPEED * dt, len) : SPEED * dt;
        const sx = (dx / len) * dist;
        const sy = (dy / len) * dist;
        const moved = moveFeet(p.x, p.y, sx, sy, walls);
        if (goal.current) {
          // walking into a wall for a while gives up the goal
          goal.current.stuck = moved.x === p.x && moved.y === p.y ? goal.current.stuck + dt : 0;
          if (goal.current.stuck > 0.4) goal.current = null;
        }
        p.x = moved.x;
        p.y = moved.y;
        p.walk += dt;
        p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      }

      const n = nearest(objects, p.x, p.y);
      const nt = n ? { kind: n.kind, i: n.i } : null;
      if (!same(nt, nearRef.current)) {
        nearRef.current = nt;
        setNear(nt);
      }

      // ---- camera follows the farmer, kept inside the map
      const cam = camera.current;
      cam.x = Math.round(Math.min(Math.max(0, p.x - viewW / 2), Math.max(0, WORLD_W - viewW)));
      cam.y = Math.round(Math.min(Math.max(0, p.y - 10 - viewH / 2), Math.max(0, WORLD_H - viewH)));
      const offX = viewW > WORLD_W ? (viewW - WORLD_W) / 2 : 0;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#86cf62";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const s = view.scale * dpr;
      ctx.setTransform(s, 0, 0, s, Math.round((offX - cam.x) * s), Math.round(-cam.y * s));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ground, 0, 0);
      if (f.decor.includes("rainbow")) drawRainbow(ctx, WORLD_W);
      if (f.decor.includes("pond")) drawPond(ctx, DECOR_SPOTS.pond.x, DECOR_SPOTS.pond.y, t);

      const blink = Math.floor(t / 500) % 2 === 0;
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
      const frames = farmer[p.facing];
      const fimg = p.moving ? frames[Math.floor(p.walk * 9) % 4] : frames[0];
      items.push({
        y: p.y,
        draw: () => {
          ctx.globalAlpha = 0.25;
          fillPx(ctx, INK, Math.round(p.x - 6), Math.round(p.y - 2), 12, 3);
          ctx.globalAlpha = 1;
          ctx.drawImage(fimg, Math.round(p.x - fimg.width / 2), Math.round(p.y - fimg.height + 1));
        },
      });
      items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

      // ---- what is in reach, and where a tap is leading
      if (n) {
        const r = n.rect;
        ctx.strokeStyle = blink ? "#ffd23f" : "#ffffff";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5);
        ctx.setLineDash([]);
      }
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
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const viewW = view.cssW / view.scale;
    const offX = viewW > WORLD_W ? (viewW - WORLD_W) / 2 : 0;
    return { x: (clientX - rect.left) / view.scale - offX + camera.current.x, y: (clientY - rect.top) / view.scale + camera.current.y };
  };

  const info = near ? describe(near) : null;

  return (
    <div>
      <div ref={wrapRef} className="overflow-hidden rounded-[1.25rem] border-[2.5px] border-ink bg-[#86cf62] shadow-[0_6px_0_0_var(--color-ink)]">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="application"
          aria-label="Bản đồ nông trại. Phím mũi tên hoặc W A S D để đi, E hoặc phím cách để làm việc với thứ ở gần. Thanh bên dưới cho biết bạn đang đứng gần gì."
          style={{ width: view.cssW || "100%", height: view.cssH || 360, imageRendering: "pixelated", touchAction: "manipulation" }}
          className="block cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-sun"
          onPointerDown={(e) => {
            canvasRef.current?.focus({ preventScroll: true });
            const w = toWorld(e.clientX, e.clientY);
            const obj = objectAt(worldObjects(live.current.farm), w.x, w.y);
            goal.current = obj ? { x: obj.spot.x, y: obj.spot.y, obj, stuck: 0 } : { x: w.x, y: w.y, obj: null, stuck: 0 };
            tapMark.current = { x: w.x, y: w.y, t: performance.now() };
          }}
          onKeyDown={(e) => {
            const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            if (KEYS[k]) {
              e.preventDefault();
              keys.current.add(k);
            } else if (k === "e" || k === " " || k === "Enter") {
              e.preventDefault();
              if (nearRef.current && !e.repeat) onAct(nearRef.current);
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
              <button type="button" onClick={() => onAct(near)} className="btn btn-primary min-h-10 px-4 py-1.5 text-sm">
                {info.action}
                <kbd className="ml-1 hidden rounded border border-ink/40 bg-card/60 px-1 text-xs font-bold text-ink sm:inline">E</kbd>
              </button>
            )}
          </>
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
