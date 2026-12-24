/**
 * How a fight in the lands is drawn, over the map, with the Monster Wood's own drawn effects: the skills' ground (a
 * warning, then the rain of arrows, the blizzard and its icicles, the meteor and its crater, the earth spikes, the
 * giant swords, the storm's bolts, the titan's golden axe), the shots (arrows, orbs, the sword's wave, the whirlwind,
 * the flying swords, the fire axes, the dragon, the ice arrow, the phoenix), the magic circle under a skill, what
 * falls from a monster (coins that pop out and spin), the bow in the farmer's hand, and the flash where a blow
 * lands. All in map pixels; each drawn effect has a fallback drawn in code until its picture has loaded.
 */
import type { Drop, Hunt, Shot, Zone } from "@/lib/farm-hunt";
import type { Shot as WoodShot } from "@/lib/battle";
import type { Tier, WeaponId } from "@/content/battle";
import { battleArt, type BattleArt, type Sprite } from "../battle/battle-sheet-art";
import { gearCanvas } from "./gear-art";
import { drawCoin, drawPickup } from "../battle/battle-art";
import { TRAIL, crisp, drawPlusGlow, weaponPic } from "../battle/held-weapon";
import { drawBasicShot, drawBigSword, drawFireAxe, drawFlySword, drawGhostAxe, drawSkillShot, drawTornado, glow as glowRgb, loadSkillArt, putSkill, shockwave } from "../battle/skill-art";

type Ctx = CanvasRenderingContext2D;
/** the light over a piece of gear on the ground, by rarity: grey-white, blue, purple, orange */
const PIECE_RGB: readonly (readonly [number, number, number])[] = [
  [235, 238, 245],
  [60, 150, 255],
  [185, 90, 255],
  [255, 160, 30],
];
/** a spark or ember thrown off (the page moves and fades them) */
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  age: number;
  color: string;
  size: number;
}
/** a skill used: the magic circle under the farmer for a moment, in its weapon's colours */
export interface Cast {
  x: number;
  y: number;
  at: number;
  weapon: WeaponId;
}

/** the drawn effects, loaded once a fight begins */
export function loadHuntArt() {
  loadSkillArt();
}

/** one of a drawn effect's frames, u (0 to 1) of the way through, drawn so wide, turned, squashed */
function fxPut(ctx: Ctx, list: Sprite[] | undefined, u: number, x: number, y: number, w: number, ang = 0, squash = 1) {
  if (!list || !list.length) return false;
  const sp = list[Math.min(list.length - 1, Math.max(0, Math.floor(u * list.length)))];
  const k = w / Math.max(...list.map((f) => f.w));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, squash);
  if (ang) ctx.rotate(ang);
  ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.w * k, sp.h * k);
  ctx.restore();
  return true;
}
/** a soft light, added */
const glow = (ctx: Ctx, x: number, y: number, r: number, rgb: readonly [number, number, number], a: number, squash = 1) => glowRgb(ctx, x, y, r, rgb, a, squash);
const ring = (ctx: Ctx, x: number, y: number, r: number, color: string, a: number, w = 1.5, dash = false) => {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  if (dash) ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
};
const disc = (ctx: Ctx, x: number, y: number, r: number, color: string, a: number, squash = 0.6) => {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
/** a jagged bolt from the sky to (x, y), when the storm's own drawing has not loaded */
function codeBolt(ctx: Ctx, x: number, y: number, a: number, seed: number) {
  ctx.save();
  ctx.globalAlpha = a;
  for (const [w, c] of [
    [4, "rgba(140,190,255,0.6)"],
    [1.5, "#ffffff"],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(seed) * 6, y - 90);
    for (let k = 1; k <= 7; k++) ctx.lineTo(x + (k === 7 ? 0 : Math.sin(seed * 3 + k * 2.1) * 7), y - 90 + (90 * k) / 7);
    ctx.stroke();
  }
  ctx.restore();
}

/** each weapon's colours: its magic circle and its light */
const CIRCLE: Record<WeaponId, { id: "circle-sword" | "circle-fire" | "circle-dragon" | "circle-wind" | "circle-arcane"; rgb: readonly [number, number, number] }> = {
  sword: { id: "circle-sword", rgb: [120, 190, 255] },
  axe: { id: "circle-fire", rgb: [255, 140, 40] },
  spear: { id: "circle-dragon", rgb: [120, 240, 210] },
  bow: { id: "circle-wind", rgb: [150, 240, 160] },
  staff: { id: "circle-arcane", rgb: [190, 130, 255] },
};

/* ---- under everyone: the magic circles, the warnings and what the skills leave on the ground */

export function drawHuntGround(ctx: Ctx, h: Hunt, t: number, casts: Cast[]) {
  const art = battleArt();
  // a skill's magic circle under the farmer, turning, opening and fading
  for (let k = casts.length - 1; k >= 0; k--) {
    const c = casts[k];
    const u = (t - c.at) / 600;
    if (u >= 1) {
      casts.splice(k, 1);
      continue;
    }
    const cc = CIRCLE[c.weapon];
    ctx.save();
    ctx.globalAlpha = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85;
    ctx.globalCompositeOperation = "lighter";
    if (!putSkill(ctx, cc.id, c.x, c.y, 40 + u * 10, u * 2, 0.55)) ring(ctx, c.x, c.y, 16 + u * 6, `rgb(${cc.rgb.join(",")})`, 1, 2);
    ctx.restore();
    glow(ctx, c.x, c.y - 4, 22, cc.rgb, 0.35 * (1 - u), 0.6);
  }
  for (const z of h.zones) drawZoneGround(ctx, z, h.t, t, art);
  // a boss's blows on their way (the kraken's arms): dark water welling up in the sand, a red ring round it that
  // pulses faster as the blow comes
  for (const th of h.threats) {
    const k = Math.max(0, Math.min(1, (h.t - th.from) / Math.max(0.1, th.at - th.from)));
    ctx.save();
    ctx.fillStyle = `rgba(16,58,66,${0.25 + 0.4 * k})`;
    ctx.beginPath();
    ctx.ellipse(th.x, th.y, th.r * (0.35 + 0.65 * k), th.r * 0.7 * (0.35 + 0.65 * k), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,70,50,${0.55 + 0.45 * Math.sin(t / (90 - 60 * k))})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(th.x, th.y, th.r, th.r * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
    // bubbles coming up
    for (let b = 0; b < 3; b++) {
      const ph = (t / 500 + b / 3 + th.x * 0.01) % 1;
      disc(ctx, th.x + Math.sin(b * 2.1 + th.y) * th.r * 0.4, th.y - ph * 5, 0.8 + ph, "#bff3ff", 0.8 * (1 - ph), 1);
    }
    ctx.restore();
  }
  for (const mk of h.marks) {
    const age = h.t - mk.at;
    const u = Math.min(1, age / 0.6);
    if (mk.kind === "splash") {
      // the sand wet where an arm came up
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - Math.min(1, age / 1.2));
      ctx.fillStyle = "#2a5560";
      ctx.beginPath();
      ctx.ellipse(mk.x, mk.y, mk.r, mk.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (age < 0.5) shockwave(ctx, mk.x, mk.y, mk.r * 1.3, age / 0.5, [190, 240, 255]);
    } else if (mk.kind === "shell") {
      // the king crab drawing in: a golden ring going out
      if (age < 0.6) shockwave(ctx, mk.x, mk.y - 8, mk.r * 1.6, u, [255, 210, 80]);
    } else if (mk.kind === "slam" || mk.kind === "call") {
      ctx.save();
      ctx.globalAlpha = 1 - u;
      if (mk.kind === "slam" && putSkill(ctx, "crack", mk.x, mk.y, mk.r * 2, 0, 0.55)) {
        // the ground cracked
      }
      ctx.restore();
      if (mk.kind === "slam") shockwave(ctx, mk.x, mk.y, mk.r, u, [255, 120, 80]);
      else ring(ctx, mk.x, mk.y, mk.r * (0.6 + age), "#b388ff", 0.6 * (1 - u), 2);
    } else if (mk.kind === "spike") {
      // the crack the spikes (or a falling sword) leave
      ctx.save();
      ctx.globalAlpha = 1 - u;
      putSkill(ctx, "crack", mk.x, mk.y, mk.r * 2.2, 0, 0.55);
      ctx.restore();
    } else if (mk.kind === "chop") {
      // the titan's chop: the ground cracked along its line, a wave going out
      ctx.save();
      ctx.globalAlpha = 1 - u;
      for (let d = 12; d < mk.r; d += 24) putSkill(ctx, "crack", mk.x + Math.cos(mk.ang) * d, mk.y + Math.sin(mk.ang) * d, 34, 0, 0.55);
      ctx.restore();
      shockwave(ctx, mk.x + Math.cos(mk.ang) * mk.r * 0.6, mk.y + Math.sin(mk.ang) * mk.r * 0.6, 40, u, [255, 210, 63]);
    } else if (mk.kind === "boom" || mk.kind === "burst") {
      ctx.save();
      ctx.globalAlpha = 1 - u;
      putSkill(ctx, "crack", mk.x, mk.y, mk.r * 2, 0, 0.55);
      if (mk.kind === "boom") putSkill(ctx, "flamering", mk.x, mk.y, mk.r * 2.4 * (0.6 + u * 0.5), 0, 0.55);
      ctx.restore();
      shockwave(ctx, mk.x, mk.y, mk.r, u, [255, 150, 60]);
    } else if (mk.kind === "dash") {
      // the charge's gust, from where the farmer was to where they are
      ctx.save();
      ctx.globalAlpha = 0.9 * (1 - u);
      if (!putSkill(ctx, "gust", mk.x + Math.cos(mk.ang) * mk.r * 0.5, mk.y - 8 + Math.sin(mk.ang) * mk.r * 0.5, mk.r, mk.ang)) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(255,240,190,1)";
        ctx.lineCap = "round";
        ctx.lineWidth = 10 * (1 - u) + 2;
        ctx.beginPath();
        ctx.moveTo(mk.x, mk.y - 6);
        ctx.lineTo(mk.x + Math.cos(mk.ang) * mk.r, mk.y - 6 + Math.sin(mk.ang) * mk.r);
        ctx.stroke();
      }
      ctx.restore();
    } else if (mk.kind === "thrust") {
      // the spear's beam of light along its thrust
      ctx.save();
      ctx.globalAlpha = 1 - u;
      ctx.globalCompositeOperation = "lighter";
      if (!putSkill(ctx, "beam", mk.x, mk.y, mk.r, mk.ang)) {
        ctx.strokeStyle = "rgba(255,240,200,1)";
        ctx.lineCap = "round";
        ctx.lineWidth = 6 * (1 - u) + 1;
        ctx.beginPath();
        ctx.moveTo(mk.x, mk.y);
        ctx.lineTo(mk.x + Math.cos(mk.ang) * mk.r, mk.y + Math.sin(mk.ang) * mk.r);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawZoneGround(ctx: Ctx, z: Zone, ht: number, t: number, art: BattleArt | null) {
  const wait = z.at - ht;
  const life = ht - z.from;
  if (z.kind === "rain" || z.kind === "frost") {
    // the ground it falls on: a circle of wind (the arrows) or the blizzard's frost
    const fade = Math.min(1, life / 0.2) * (z.n <= 1 && wait < 0.15 ? Math.max(0, wait / 0.15) : 1);
    if (z.kind === "rain") {
      ctx.save();
      ctx.globalAlpha = 0.7 * fade;
      if (!putSkill(ctx, "circle-wind", z.x, z.y, z.r * 2.3, t / 900, 0.55)) ring(ctx, z.x, z.y, z.r, "#ffd27a", 1, 1.5, true);
      ctx.restore();
    } else {
      disc(ctx, z.x, z.y, z.r, "#cfefff", 0.22 * fade);
      ctx.save();
      ctx.globalAlpha = fade;
      fxPut(ctx, art?.fx.frost, 0.35 + (((t / 110) % 4) / 4) * 0.5, z.x, z.y + 2, z.r * 2.4, 0, 0.6);
      ctx.restore();
    }
    return;
  }
  if (wait <= 0) return;
  // a warning where it will fall, closing in as it comes
  const total = Math.max(0.1, z.at - z.from);
  const k = 1 - Math.max(0, Math.min(1, wait / total));
  if (z.kind === "chop") {
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.rotate(z.ang ?? 0);
    ctx.globalAlpha = 0.2 + 0.25 * k;
    ctx.fillStyle = "#ffb21f";
    ctx.fillRect(0, -z.r * 0.6, (z.len ?? 0) * k, z.r * 1.2);
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = "#ffd23f";
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(0, -z.r * 0.6, z.len ?? 0, z.r * 1.2);
    ctx.restore();
    return;
  }
  const rgb = z.kind === "meteor" ? "255,90,42" : z.kind === "bolt" ? "158,197,255" : z.kind === "spike" ? "201,180,143" : "200,230,255";
  disc(ctx, z.x, z.y, z.r, `rgb(${rgb})`, 0.12 + 0.18 * k);
  ring(ctx, z.x, z.y, z.r * k, `rgb(${rgb})`, 0.9, 1.5);
  ring(ctx, z.x, z.y, z.r, `rgb(${rgb})`, 0.6, 1, true);
}

/* ---- what lies about: coins popping out of a monster, spinning and shining; potions and weapons */

export function drawHuntDrops(ctx: Ctx, h: Hunt, t: number, inView: (x: number, y: number) => boolean) {
  const art = battleArt();
  // put on whole pixels of the screen, as the farmer is (whole pixels of the map are several of the screen's: a coin
  // drawn in to the farmer on them stepped along while the farmer glided)
  const s = ctx.getTransform().a || 1;
  const sn = (v: number) => Math.round(v * s) / s;
  for (const d of h.drops) {
    if (!inView(d.x, d.y)) continue;
    const { x, y, lift } = dropAt(d, h.t);
    // landed, it starts to bob, gently at first (no jump as it lands)
    const bob = Math.sin((h.t + d.id) * 4) * 1.2 * Math.max(0, Math.min(1, (h.t - d.born - 0.45) / 0.3));
    // its shadow stays on the ground, smaller as it flies
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(sn(x), sn(y), Math.max(2, 4 - lift / 6), 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const top = sn(y - lift - 1 + bob);
    if (d.kind === "coin") {
      // a heap for many: a coin per two, turning, and a glint now and then
      const n = Math.min(3, Math.ceil(d.n / 2));
      for (let k = 0; k < n; k++) {
        const cx = sn(x) + (k - (n - 1) / 2) * 3;
        const cy = top - k;
        const sp = art?.pick.coin;
        if (sp) {
          const turn = Math.abs(Math.cos((t + d.id * 300 + k * 200) / 220));
          const w = Math.max(1.5, sp.w * turn);
          ctx.drawImage(sp.img, cx - w / 2, cy - sp.h, w, sp.h);
        } else drawCoin(ctx, cx - 3, cy - 7, t + d.id * 70 + k * 40);
      }
      if ((Math.floor(t / 90) + d.id) % 17 === 0) glow(ctx, sn(x) + 2, top - 5, 5, [255, 240, 160], 0.9);
    } else if (d.kind === "hp" || d.kind === "mp") {
      const sp = art?.pick[d.kind === "hp" ? "heart" : "mana"];
      glow(ctx, x, top - 4, 8, d.kind === "hp" ? [255, 90, 80] : [90, 150, 255], 0.35 + 0.15 * Math.sin(t / 200));
      if (sp) ctx.drawImage(sp.img, sn(x - sp.w / 2), top - sp.h, sp.w, sp.h);
      else drawPickup(ctx, d.kind === "hp" ? "heart" : "mana", sn(x) - 2, top - 6);
    } else if (d.kind === "stone" || d.kind === "blessed") {
      // enhance stones for the anvil: blue crystals (a heap for many), a blessed stone gold, each glinting
      const gold = d.kind === "blessed";
      glow(ctx, sn(x), top - 4, gold ? 11 : 8, gold ? [255, 210, 80] : [90, 170, 255], (gold ? 0.5 : 0.35) + 0.15 * Math.sin(t / 180 + d.id));
      const many = gold ? 1 : Math.min(3, d.n);
      for (let k = 0; k < many; k++) drawCrystal(ctx, sn(x) + (k - (many - 1) / 2) * 4, top - (k === 1 ? 1 : 0), gold, t + d.id * 200 + k * 150);
    } else if (d.kind === "piece" && d.piece) {
      // a piece of the hunter's gear: a beam in its rarity's colour (taller the rarer), a ring of light under a
      // legendary one, twinkles over an epic or better
      const p = d.piece;
      const rgb = PIECE_RGB[p.rarity];
      const c = rgb.join(",");
      const tall = 30 + p.rarity * 12;
      const wide = 7 + p.rarity * 2;
      const pulse = 0.5 + 0.5 * Math.sin(t / 170 + d.id);
      ctx.save();
      // the beam: its colour laid on, then a bright core added over it
      const g = ctx.createLinearGradient(x, top - tall, x, top + 2);
      g.addColorStop(0, `rgba(${c},0)`);
      g.addColorStop(0.6, `rgba(${c},${0.22 + 0.06 * p.rarity})`);
      g.addColorStop(1, `rgba(${c},${0.5 + 0.08 * p.rarity})`);
      ctx.fillStyle = g;
      ctx.fillRect(x - wide / 2, top - tall, wide, tall + 2);
      ctx.globalCompositeOperation = "lighter";
      const core = ctx.createLinearGradient(x, top - tall, x, top + 2);
      core.addColorStop(0, "rgba(255,255,255,0)");
      core.addColorStop(1, `rgba(255,255,255,${0.35 + 0.25 * pulse})`);
      ctx.fillStyle = core;
      ctx.fillRect(x - 1, top - tall * 0.8, 2, tall * 0.8 + 2);
      // an epic or better: motes rising up the beam
      if (p.rarity >= 2) {
        for (let k = 0; k < 2 + p.rarity; k++) {
          const f = ((t / 900 + k / (2 + p.rarity) + d.id * 0.37) % 1 + 1) % 1;
          ctx.fillStyle = `rgba(${c},${1 - f})`;
          ctx.fillRect(sn(x + Math.sin(f * 9 + k * 2) * (wide / 2 - 1)), sn(top - 4 - f * tall), 1, 1);
        }
      }
      ctx.restore();
      // a legendary one: a ring of its colour turning on the ground
      if (p.rarity >= 3) {
        ctx.save();
        ctx.globalAlpha = 0.65 + 0.3 * pulse;
        ctx.strokeStyle = `rgb(${c})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, 9 + pulse * 2, 3.5 + pulse * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      glow(ctx, x, top - 6, 9 + p.rarity * 2, rgb, 0.5 + 0.08 * p.rarity);
      ctx.drawImage(gearCanvas(p.slot, p.set), sn(x) - 6, top - 12, 12, 11);
      if (p.rarity >= 1 && (Math.floor(t / 120) + d.id) % 9 === 0) glow(ctx, sn(x) + 4, top - 11, 4, [255, 255, 255], 0.9);
    } else if (d.weapon) {
      // a weapon: a beam of light over it, so it is seen from afar
      const pic = weaponPic(d.weapon, d.tier ?? 1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createLinearGradient(x, top - 40, x, top + 2);
      g.addColorStop(0, "rgba(255,230,120,0)");
      g.addColorStop(1, `rgba(255,230,120,${0.35 + 0.15 * Math.sin(t / 150)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x - 5, top - 40, 10, 42);
      ctx.restore();
      glow(ctx, x, top - 6, 10, [255, 220, 110], 0.5);
      if (pic) ctx.drawImage(pic, sn(x) - 8, top - 14, 16, 16);
    }
  }
}
/** where a drop is drawn: popping out in an arc from where it fell, then lying, then drawn in */
/** an enhance stone standing on (x, y): a cut crystal, lit on one side, a glint now and then */
function drawCrystal(ctx: Ctx, x: number, y: number, gold: boolean, t: number) {
  const [dark, mid, light] = gold ? ["#8a5a10", "#f0b830", "#fff2a8"] : ["#1d3f8a", "#3f8cff", "#bfe2ff"];
  ctx.save();
  ctx.fillStyle = "#1d1a24";
  ctx.beginPath();
  ctx.moveTo(x, y - 8.5);
  ctx.lineTo(x + 3.8, y - 4);
  ctx.lineTo(x + 2.3, y + 0.5);
  ctx.lineTo(x - 2.3, y + 0.5);
  ctx.lineTo(x - 3.8, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.moveTo(x, y - 7.5);
  ctx.lineTo(x + 3, y - 4);
  ctx.lineTo(x + 1.8, y - 0.3);
  ctx.lineTo(x - 1.8, y - 0.3);
  ctx.lineTo(x - 3, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x, y - 7.5);
  ctx.lineTo(x + 3, y - 4);
  ctx.lineTo(x + 1.8, y - 0.3);
  ctx.lineTo(x, y - 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light;
  ctx.fillRect(x - 2, y - 5, 1, 2);
  if (Math.floor(t / 110) % 19 === 0) glow(ctx, x - 1, y - 6, 4, [255, 255, 255], 0.9);
  ctx.restore();
}

function dropAt(d: Drop, ht: number) {
  const age = ht - d.born;
  const pop = 0.45;
  if (d.ox === undefined || age >= pop) return { x: d.x, y: d.y, lift: 0 };
  const k = age / pop;
  const e = 1 - (1 - k) * (1 - k);
  return { x: d.ox + (d.x - d.ox) * e, y: (d.oy ?? d.y) + (d.y - (d.oy ?? d.y)) * e, lift: Math.sin(k * Math.PI) * 16 * (1 - k * 0.3) };
}

/** a kraken's arm coming up out of the sand and going back, with its spray */
function drawArm(ctx: Ctx, x: number, y: number, age: number) {
  const up = age < 0.16 ? age / 0.16 : Math.max(0, 1 - (age - 0.16) / 0.5);
  const tall = 34 * up;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - 2, y);
    ctx.quadraticCurveTo(x + 9, y - tall * 0.55, x + 3, y - tall);
    ctx.quadraticCurveTo(x - 2, y - tall - 7 * up, x - 8, y - tall + 1);
  };
  for (const [w, c] of [[8, "#0b2f2b"], [6, "#1f7a6e"], [2.2, "#46b8a4"]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w * (0.55 + 0.45 * up);
    path();
    ctx.stroke();
  }
  // its suckers, on the inside of the curve
  for (let k = 1; k < 5; k++) {
    const q = k / 5;
    const sx = x - 2 + (11 * q - 8 * q * q) - 3;
    const sy = y - tall * q;
    disc(ctx, sx, sy, 0.9, "#e9dca8", up, 1);
  }
  // the spray, flying out and falling
  for (let k = 0; k < 12; k++) {
    const a = Math.PI * (0.12 + 0.76 * (k / 11));
    const v = 40 + ((k * 37) % 23);
    const dx = Math.cos(a) * v * age;
    const dy = -Math.sin(a) * v * age + 110 * age * age;
    disc(ctx, x + dx, y + dy - 2, 1.1, k % 3 ? "#ffffff" : "#9fe3ff", Math.max(0, 1 - age / 0.75), 1);
  }
  ctx.restore();
}

/* ---- the shots */

export function drawHuntShots(ctx: Ctx, h: Hunt, weapon: WeaponId, tier: Tier, t: number, inView: (x: number, y: number) => boolean, sparks: Spark[]) {
  const art = battleArt();
  const spark = (x: number, y: number, color: string, vx = 0, vy = 0) => sparks.push({ x, y, vx: vx + (Math.random() - 0.5) * 14, vy: vy - Math.random() * 10, g: 20, life: 0.35 + Math.random() * 0.2, age: 0, color, size: 1 });
  for (const s of h.shots) {
    if (!inView(s.x, s.y)) continue;
    drawShot(ctx, s, h.t, weapon, tier, t, art, spark);
  }
}

function drawShot(ctx: Ctx, s: Shot, ht: number, weapon: WeaponId, tier: Tier, t: number, art: BattleArt | null, spark: (x: number, y: number, color: string, vx?: number, vy?: number) => void) {
  const ang = Math.atan2(s.vy, s.vx);
  const x = s.x;
  const y = s.y - 8;
  // the wood's drawings take a shot of their own: the same flight, its look
  const as = (kind: WoodShot["kind"], extra: Partial<WoodShot> = {}) => ({ id: 0, x, y, vx: s.vx, vy: s.vy, r: s.r, dmg: 0, from: "hero", kind, life: s.life, blast: 0, tick: 0, ...extra }) as WoodShot;
  const rgb = TRAIL[weapon][Math.max(0, tier - 1)];
  const sprite = (sp: Sprite | undefined, turn: number, k = 1) => {
    if (!sp) return false;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(turn);
    ctx.drawImage(sp.img, -sp.ax * k, -sp.ay * k, sp.w * k, sp.h * k);
    ctx.restore();
    return true;
  };
  switch (s.kind) {
    case "arrow":
      if (s.mine) glow(ctx, x, y, 7, [255, 250, 220], 0.3);
      if (!sprite(art?.shots.arrow, ang)) disc(ctx, x, y, 1.5, "#f5e6c8", 1, 1);
      break;
    case "dart":
    case "bone":
      if (!sprite(art?.shots[s.kind], ang)) disc(ctx, x, y, 1.5, "#eee5cf", 1, 1);
      break;
    case "orb":
      // the staff's orb of light, in its tier's colour; a monster's, its own
      if (s.mine) drawBasicShot(ctx, as("fireball", { style: "staff" }), t, rgb, null, spark);
      else {
        glow(ctx, x, y, 9, [255, 120, 220], 0.55);
        if (!sprite(art?.shots.orb, 0)) disc(ctx, x, y, 3, "#d8b8ff", 1, 1);
      }
      break;
    case "wave":
      drawSkillShot(ctx, as("wave"), t, spark);
      break;
    case "axe":
      if (s.mine) drawSkillShot(ctx, as("axe"), t, spark);
      break;
    case "ice":
      drawSkillShot(ctx, as("ice"), t, spark);
      break;
    case "phoenix":
      drawSkillShot(ctx, as("phoenix"), t, spark);
      break;
    case "tornado":
      // on the ground, not in the air
      drawTornado(ctx, { ...as("tornado"), y: s.y }, t, spark);
      break;
    case "sword":
      drawFlySword(ctx, as("flysword"), t, spark);
      break;
    case "fireaxe":
      drawFireAxe(ctx, as("fireaxe"), t, spark);
      break;
    case "dragon":
      drawDragonShot(ctx, s, ht, t, art, spark);
      break;
    case "fire":
      glow(ctx, x, y, 14, [255, 120, 40], 0.6);
      if (!fxPut(ctx, art?.fx.fireball.slice(1), ((t / 70) % 3) / 3, x, y, 6 * s.r + 8, ang)) disc(ctx, x, y, s.r * 0.6, "#ff7a1a", 1, 1);
      if (Math.random() < 0.7) spark(x, y, Math.random() > 0.5 ? "#ffb02e" : "#ff6a2a", -s.vx * 0.1, -s.vy * 0.1);
      break;
    default: {
      // a monster's snowball, poison or curse
      const col = { snow: "#e6f7ff", poison: "#7bd94a", curse: "#b388ff" } as Record<string, string>;
      glow(ctx, x, y, 8, s.kind === "poison" ? [120, 220, 80] : s.kind === "curse" ? [180, 130, 255] : [190, 230, 255], 0.5);
      disc(ctx, x, y, Math.max(2, s.r * 0.6), col[s.kind] ?? "#ffffff", 1, 1);
    }
  }
}

/** the spear's dragon: winding along its flight, the wood's drawn head, rings and tail */
function drawDragonShot(ctx: Ctx, s: Shot, ht: number, t: number, art: BattleArt | null, spark: (x: number, y: number, color: string, vx?: number, vy?: number) => void) {
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / sp;
  const uy = s.vy / sp;
  const age = ht - (s.born ?? ht);
  const body: { x: number; y: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const back = Math.min(i * 5, age * sp);
    const wob = Math.sin((age - back / sp) * 9) * 9;
    body.push({ x: s.x - ux * back - uy * wob, y: s.y - uy * back + ux * wob });
  }
  const fade = Math.min(1, age / 0.08, s.life / 0.25);
  glow(ctx, body[0].x, body[0].y - 10, 18, [255, 140, 60], 0.45 * fade);
  if (Math.random() < 0.6) spark(body[0].x, body[0].y - 10, ["#ffd23f", "#f28a2e", "#e0453a"][Math.floor(Math.random() * 3)]);
  if (!art) {
    body.forEach((b, k) => disc(ctx, b.x, b.y - 10, 4.5 - k * 0.2, k === 0 ? "#ff7a1a" : k % 2 ? "#e8431f" : "#ff9a2e", fade, 1));
    return;
  }
  const d = art.dragon;
  const n = body.length;
  const at = (i: number) => ({ x: body[i].x, y: body[i].y - 10 - Math.sin(t / 90 - i * 0.7) });
  const turned = (spr: Sprite, x: number, y: number, a: number, k = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    if (Math.cos(a) < 0) ctx.scale(1, -1);
    ctx.drawImage(spr.img, -spr.ax * k, -spr.ay * k, spr.w * k, spr.h * k);
    ctx.restore();
  };
  ctx.save();
  ctx.globalAlpha = 0.28 * fade;
  ctx.fillStyle = "#1b1030";
  ctx.beginPath();
  ctx.ellipse(body[0].x, body[0].y + 2, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = fade;
  const end = at(n - 1);
  const prev = at(n - 2);
  turned(d.tail, end.x, end.y, Math.atan2(prev.y - end.y, prev.x - end.x), 0.85);
  for (let i = n - 2; i >= 1; i--) {
    const p = at(i);
    const k = 0.55 + 0.45 * (1 - i / n);
    const ring2 = i % 3 === 1 ? d.fin : d.body;
    ctx.drawImage(ring2.img, p.x - ring2.ax * k, p.y - ring2.ay * k, ring2.w * k, ring2.h * k);
  }
  const head = at(0);
  const hang = Math.atan2(head.y - at(2).y, head.x - at(2).x);
  turned(d.head[Math.floor(t / 110) % d.head.length], head.x, head.y, hang);
  ctx.restore();
}

/* ---- over everyone: what falls from the sky, the blasts, and the flash where a blow lands */

export function drawHuntOver(ctx: Ctx, h: Hunt, t: number, hits: { x: number; y: number; at: number; crit: boolean; ang: number; melee: boolean }[], sparks: Spark[]) {
  const art = battleArt();
  for (const z of h.zones) {
    const wait = z.at - h.t;
    const total = Math.max(0.1, z.at - z.from);
    const k = 1 - Math.max(0, Math.min(1, wait / total));
    if (z.kind === "meteor" && wait > 0) {
      // the meteor coming down at a slant, burning
      const mx = z.x + 70 * (1 - k);
      const my = z.y - 150 * (1 - k);
      glow(ctx, mx, my - 6, 24, [255, 120, 40], 0.7);
      if (!putSkill(ctx, "meteor", mx, my, 36)) disc(ctx, mx, my - 6, 9, "#ff7a1a", 1, 1);
      if (Math.random() < 0.9) sparks.push({ x: mx + 6, y: my - 12, vx: 20 + Math.random() * 20, vy: -20 - Math.random() * 10, g: -2, life: 0.4, age: 0, color: ["#ffb02e", "#ff6a2a", "#ffe27a"][Math.floor(Math.random() * 3)], size: 2 });
    } else if (z.kind === "sword" && wait > 0) {
      // a great sword dropping point first
      glow(ctx, z.x, z.y - 14 - 110 * (1 - k), 14, [140, 200, 255], 0.5);
      drawBigSword(ctx, z.x, z.y - 110 * (1 - k), Math.min(1, k * 3));
    } else if (z.kind === "chop" && wait > 0) {
      // the golden axe raised over its line, then brought down
      ctx.save();
      ctx.translate(z.x, z.y - 6);
      ctx.rotate(z.ang ?? 0);
      ctx.globalAlpha = Math.min(1, k * 3);
      drawGhostAxe(ctx, z.len ?? 150, z.r, 1 - k);
      ctx.restore();
    } else if (z.kind === "bolt" && wait > 0 && art) {
      // the storm cloud gathering over its monster
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 2);
      fxPut(ctx, art.storm.cloud, k, z.x, z.y - 84, 50);
      ctx.restore();
    } else if (z.kind === "rain" && wait <= 0) {
      // arrows falling all over the ground it covers, point down
      for (let j = 0; j < 9; j++) {
        const ph = (((t / 320 + j * 0.37) % 1) + 1) % 1;
        const ax = z.x + Math.sin(j * 12.9) * z.r * 0.85;
        const ay = z.y + Math.cos(j * 7.3) * z.r * 0.5;
        const top = ay - 70 * (1 - ph);
        ctx.save();
        ctx.globalAlpha = ph < 0.85 ? 1 : (1 - ph) / 0.15;
        if (!putSkill(ctx, "arrowdown", ax, top, 9)) {
          ctx.strokeStyle = "#f5e6c8";
          ctx.beginPath();
          ctx.moveTo(ax + 3, top - 9);
          ctx.lineTo(ax, top);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (z.kind === "frost" && wait <= 0) {
      // icicles dropping into the blizzard
      for (let j = 0; j < 5; j++) {
        const ph = (((t / 450 + j * 0.31) % 1) + 1) % 1;
        const ix = z.x + Math.sin(j * 5.1) * z.r * 0.7;
        const iy = z.y + Math.cos(j * 3.7) * z.r * 0.35;
        ctx.save();
        ctx.globalAlpha = ph < 0.85 ? 0.95 : (1 - ph) / 0.15;
        if (!putSkill(ctx, "icicle", ix, iy - 60 * (1 - ph), 8)) disc(ctx, ix, iy - 60 * (1 - ph), 1.5, "#ffffff", 1, 1);
        ctx.restore();
      }
    }
  }
  for (const mk of h.marks) {
    const age = h.t - mk.at;
    const u = Math.min(1, age / 0.6);
    if (mk.kind === "splash" && age < 0.75) drawArm(ctx, mk.x, mk.y, age);
    if (mk.kind === "boom" || mk.kind === "burst") {
      const w = mk.r * (mk.kind === "boom" ? 2.8 : 2.4);
      if (!fxPut(ctx, art?.fx.boom, u * 1.3, mk.x, mk.y - 4, w)) disc(ctx, mk.x, mk.y, mk.r * (0.5 + u), "#ff8a2a", 0.7 * (1 - u));
      glow(ctx, mk.x, mk.y - 4, mk.r * 1.3, [255, 160, 60], 0.6 * (1 - u));
    } else if (mk.kind === "bolt") {
      // the storm's pillar of lightning, then its strike on the ground
      if (art) {
        if (age < 0.4) {
          const v = age / 0.4;
          const sp = art.storm.pillar[v < 0.12 ? 0 : v < 0.5 ? 1 : v < 0.8 ? 2 : 3];
          const kk = 84 / Math.max(...art.storm.pillar.map((p) => p.h));
          ctx.drawImage(sp.img, mk.x - sp.ax * kk, mk.y + 2 - sp.ay * kk, sp.w * kk, sp.h * kk);
        }
        fxPut(ctx, art.storm.impact, u, mk.x, mk.y + 2, 46);
      } else if (age < 0.25) codeBolt(ctx, mk.x, mk.y - 4, 1 - age / 0.25, mk.x + mk.y);
      glow(ctx, mk.x, mk.y - 6, 22, [170, 200, 255], 0.8 * (1 - u));
    } else if (mk.kind === "spike") {
      // the earth spikes up out of the ground, then sinking
      const up = age < 0.1 ? age / 0.1 : Math.max(0, 1 - (age - 0.3) / 0.3);
      if (up > 0) {
        ctx.save();
        ctx.translate(mk.x, mk.y);
        ctx.scale(1, up);
        if (!putSkill(ctx, "spikes", 0, 0, mk.r * 2.2)) {
          ctx.fillStyle = "#a8977f";
          for (let j = 0; j < 3; j++) {
            ctx.beginPath();
            ctx.moveTo(-8 + j * 8 - 4, 0);
            ctx.lineTo(-8 + j * 8, -14);
            ctx.lineTo(-8 + j * 8 + 4, 0);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    } else if (mk.kind === "chop" && age < 0.25) {
      // the golden axe down along the line
      ctx.save();
      ctx.translate(mk.x, mk.y - 6);
      ctx.rotate(mk.ang);
      ctx.globalAlpha = 1 - age / 0.25;
      drawGhostAxe(ctx, mk.r, 22, 0);
      ctx.restore();
    }
  }
  // the flash where a blow landed: a slash for a blade, a star for a shot
  for (let k = hits.length - 1; k >= 0; k--) {
    const e = hits[k];
    const age = (t - e.at) / 1000;
    if (age > 0.25) {
      hits.splice(k, 1);
      continue;
    }
    const u = age / 0.25;
    ctx.save();
    if (e.melee) {
      if (!fxPut(ctx, art?.fx.slash, u, e.x, e.y - 2, e.crit ? 30 : 22, e.ang)) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 7 + u * 3, e.ang - 1.1 + u * 0.6, e.ang + 1.1 + u * 0.6);
        ctx.stroke();
      }
    } else {
      ctx.globalAlpha = 1 - u;
      if (!putSkill(ctx, "star", e.x, e.y, (e.crit ? 18 : 12) * (0.6 + u * 0.6))) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        const r = (e.crit ? 9 : 6) * (0.5 + u);
        for (let a = 0; a < 4; a++) {
          const an = (a / 4) * Math.PI * 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(e.x + Math.cos(an) * r * 0.3, e.y + Math.sin(an) * r * 0.3);
          ctx.lineTo(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    if (e.crit) glow(ctx, e.x, e.y, 14, [255, 220, 80], 0.7 * (1 - u));
  }
}

/**
 * The bow in the farmer's hand, held out before them toward its aim: limbs across the aim, the string drawn back
 * to the hand with an arrow on it as the shot is loosed.
 */
export function drawBowHeld(ctx: Ctx, tier: Tier, x: number, y: number, aim: number, draw: number, behind: boolean, plus = 0, t = 0) {
  const pic = weaponPic("bow", tier);
  if (!pic) return;
  // held at chest height, a little out from the body; behind it when facing away
  const hx = x + Math.cos(aim) * (behind ? 3 : 6);
  const hy = y - 11 + Math.sin(aim) * 3;
  const nx = -Math.sin(aim);
  const ny = Math.cos(aim);
  // the string first (behind the limbs), pulled back to the hand by `draw`
  const back = 1 + 5 * draw;
  const sx = hx - Math.cos(aim) * back;
  const sy = hy - Math.sin(aim) * back;
  const ax = Math.cos(aim);
  const ay = Math.sin(aim);
  ctx.save();
  ctx.lineCap = "round";
  // a thin string of waxed thread, not a white line
  ctx.strokeStyle = "rgba(226,214,186,0.8)";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(hx + nx * 6.3 - ax * 1.5, hy + ny * 6.3 - ay * 1.5);
  ctx.lineTo(sx, sy);
  ctx.lineTo(hx - nx * 6.3 - ax * 1.5, hy - ny * 6.3 - ay * 1.5);
  ctx.stroke();
  if (draw > 0) {
    // the arrow on the string: a wooden shaft, an iron head, two red feathers at the nock
    const tx = sx + ax * 12;
    const ty = sy + ay * 12;
    ctx.strokeStyle = "#7a4a22";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx - ax * 1.5, ty - ay * 1.5);
    ctx.stroke();
    ctx.fillStyle = "#cfd6e0";
    ctx.beginPath();
    ctx.moveTo(tx + ax * 1.5, ty + ay * 1.5);
    ctx.lineTo(tx - ax * 1.5 + nx * 1.3, ty - ay * 1.5 + ny * 1.3);
    ctx.lineTo(tx - ax * 1.5 - nx * 1.3, ty - ay * 1.5 - ny * 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e0483a";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const k of [1, -1]) {
      ctx.moveTo(sx + ax * 0.5, sy + ay * 0.5);
      ctx.lineTo(sx + ax * 3 + nx * k * 1.4, sy + ay * 3 + ny * k * 1.4);
    }
    ctx.stroke();
  }
  ctx.restore();
  // the picture lies corner to corner, its grip in the middle: turned so its limbs stand across the aim
  ctx.save();
  ctx.translate(Math.round(hx * 2) / 2, Math.round(hy * 2) / 2);
  ctx.rotate(aim - Math.PI / 4);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(crisp(pic), -7, -7, 14, 14);
  ctx.restore();
  // struck high at the anvil: the bow's limbs glowing
  drawPlusGlow(ctx, hx - nx * 7, hy - ny * 7, Math.atan2(ny, nx), 14, plus, t);
}
