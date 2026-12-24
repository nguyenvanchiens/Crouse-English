"use client";

/**
 * The character sheet: the hunter as they stand, with a slot for each thing worn round them (the weapon, armour and
 * ring from the hunters' camp; a hat, a necklace, gloves and boots found on monsters), their combat power, and the
 * bag beside it: a tap on a piece shows it against the one worn, to put on, take off, lock or break down into enhance
 * stones. Then the stats, with the points each hunter level gives to put into four attributes, and everything else
 * carried: potions, the anvil's materials, the weapons, armour and rings, and the smithy's gear chest.
 */
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ARMORS, POTIONS, POTION_MAX, RINGS, TIERS, WEAPONS, armorById, ringById, tierStars, weaponName, type ArmorId, type RingId, type Tier, type WeaponId } from "@/content/battle";
import { MATS, MAT_IDS } from "@/content/forge";
import { STYLE } from "@/content/hunt";
import { ATTRS, ATTR_IDS, BAG_MAX, CHEST, POINTS_PER_LEVEL, RARITY, RESET_COST, SETS, SLOTS, SLOT_INFO, STAT_IDS, STAT_INFO, type AttrId, type Rarity, type Slot, type StatId } from "@/content/hero-gear";
import { countOf, type Kit } from "@/lib/battle-gear";
import { plusOf } from "@/lib/forge-plus";
import { combatPower, fighterOf, hunterLevel, type Fighter } from "@/lib/farm-hunt";
import { bonusParts, canSalvage, equip, isWorn, junk, pieceName, points, salvageValue, setCounts, unequip, wornPieces, type Piece, type Stats } from "@/lib/hero-gear";
import type { Look } from "@/lib/farm";
import { gearRuns } from "./gear-art";
import { MatIcon, PlusWeaponIcon } from "./forge-icons";
import { FarmerPreview } from "./farm-world";

export type HeroTab = "gear" | "stats" | "items";
/** a slot round the hunter: the four for found gear, and the camp's three */
type DollSlot = Slot | "weapon" | "armor" | "ring";
type Pick = { kind: "piece"; id: number } | { kind: "slot"; slot: "weapon" | "armor" | "ring" } | null;

export interface HeroActions {
  onEquip: (id: number) => void;
  onUnequip: (slot: Slot) => void;
  onLock: (id: number) => void;
  onSalvage: (ids: number[]) => void;
  onWearBest: () => void;
  onSort: () => void;
  onAttr: (id: AttrId, n: number) => void;
  onResetAttrs: () => void;
  /** the smithy's chest bought: the piece in it, or null when it could not be */
  onChest: () => Piece | null;
  onChoose: (id: WeaponId, tier: Tier) => void;
  onWearArmor: (id: ArmorId | null) => void;
  onWearRing: (id: RingId | null) => void;
  onBuyPotion: (id: "hp" | "mp") => void;
  /** the clothes dialog */
  onOutfit: () => void;
  /** a new piece looked at */
  onSeen: (id: number) => void;
}

/* ---- small pictures */

/** a piece's picture: its slot's shape in its set's colours, crisp at any size */
export function PieceIcon({ slot, set, size = 32 }: { slot: Slot; set: number; size?: number }) {
  return (
    <svg viewBox="0 0 12 11" width={size} height={(size * 11) / 12} shapeRendering="crispEdges" aria-hidden className="shrink-0">
      {gearRuns(slot, set).map((r, k) => (
        <rect key={k} x={r.x} y={r.y} width={r.n} height={1} fill={r.c} />
      ))}
    </svg>
  );
}

const pct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;
/** a stat's amount as written: "+12" or "+3.5%" */
export const statText = (id: StatId, v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v)}${STAT_INFO[id].pct ? "%" : ""}`;
const rarityStyle = (r: Rarity): CSSProperties => ({ borderColor: RARITY[r].color, backgroundColor: `${RARITY[r].color}1f`, ["--glow" as string]: RARITY[r].glow });

/** a piece in a square: framed in its rarity's colour, its level in the corner, marks for worn, locked and new */
function PieceTile({ p, worn, selected, onClick, size = "md" }: { p: Piece; worn?: boolean; selected?: boolean; onClick?: () => void; size?: "md" | "lg" }) {
  const name = pieceName(p);
  const label = `${name.en} · ${name.vi}, ${RARITY[p.rarity].vi}, cấp ${p.lv}${worn ? ", đang mặc" : ""}${p.locked ? ", đã khoá" : ""}${p.fresh ? ", mới" : ""}`;
  // a picture only (in the card that shows it), or a button
  const Tag = onClick ? "button" : "span";
  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick, "aria-pressed": selected, "aria-label": label } : { role: "img", "aria-label": label })}
      style={rarityStyle(p.rarity)}
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-lg border-[2.5px] ${size === "lg" ? "size-[3.25rem]" : "size-12"} ${selected ? "outline outline-[3px] outline-offset-1 outline-ink" : ""} ${p.rarity === 3 ? "gear-legend" : ""}`}
    >
      {p.rarity >= 2 && <span aria-hidden className="gear-glint pointer-events-none absolute inset-0" />}
      <PieceIcon slot={p.slot} set={p.set} size={size === "lg" ? 34 : 30} />
      <span aria-hidden className="absolute bottom-0 right-0.5 text-[10px] font-extrabold leading-none text-ink [text-shadow:0_0_2px_#fff,0_0_2px_#fff]">
        {p.lv}
      </span>
      {worn && (
        <span aria-hidden className="absolute left-0 top-0 rounded-br-md bg-ink px-1 text-[9px] font-extrabold leading-3 text-white">
          E
        </span>
      )}
      {p.locked && (
        <span aria-hidden className="absolute right-0 top-0 text-[10px] leading-none">
          🔒
        </span>
      )}
      {p.fresh && !worn && <span aria-hidden className="absolute right-0.5 top-0.5 size-2 rounded-full border border-white bg-[#ff3b30]" />}
    </Tag>
  );
}

/* ---- the panel */

export function HeroPanel({ kit, coins, xp, look, start = "gear", ...act }: { kit: Kit; coins: number; xp: number; look: Look; start?: HeroTab } & HeroActions) {
  const [tab, setTab] = useState<HeroTab>(start);
  const lv = hunterLevel(xp);
  const f = fighterOf(kit, lv.lv);
  const power = combatPower(f);
  const pts = points(kit, lv.lv);
  return (
    <div>
      {/* the hunter at a glance: level, experience, combat power, points to spend */}
      <div className="flex items-center gap-2 rounded-xl border-2 border-ink/20 bg-card px-2 py-1.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-[#6343e0] font-display text-lg font-extrabold text-white">{lv.lv}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight">
            <span lang="en">Hunter Lv {lv.lv}</span> <span className="font-semibold text-ink-soft">· Thợ săn cấp {lv.lv}</span>
          </p>
          <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ink/15" role="progressbar" aria-label="Kinh nghiệm thợ săn" aria-valuemin={0} aria-valuemax={lv.need} aria-valuenow={lv.into}>
            <div className="h-full bg-[#7c5cff]" style={{ width: `${(lv.into / lv.need) * 100}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-ink-soft short:hidden">
            {lv.into}/{lv.need} XP · <span lang="en">+{POINTS_PER_LEVEL} points each level</span>
          </p>
        </div>
        <div className="shrink-0 rounded-xl border-2 border-ink bg-[#2b1d2e] px-2.5 py-1 text-center text-white shadow-[0_2px_0_0_var(--color-ink)]">
          <p className="text-[10px] font-bold uppercase leading-none tracking-wide text-[#ffd27a]">
            <span lang="en">Power</span> · Lực chiến
          </p>
          <p key={power} className="stress-pop font-display text-xl font-extrabold leading-tight tabular-nums">
            {power.toLocaleString("vi-VN")}
          </p>
        </div>
      </div>
      <div role="tablist" aria-label="Nhân vật" className="mt-2 grid grid-cols-3 gap-1">
        {(
          [
            ["gear", "🎽", "Gear", "Trang bị", kit.bag.filter((p) => p.fresh).length],
            ["stats", "📊", "Stats", "Chỉ số", pts.free],
            ["items", "🎒", "Items", "Vật phẩm", 0],
          ] as const
        ).map(([id, icon, en, vi, badge]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="relative min-h-11 rounded-xl border-2 border-ink/30 bg-card px-0.5 text-[13px] font-bold leading-tight aria-selected:border-ink aria-selected:bg-sun sm:text-sm short:min-h-9"
          >
            {icon} <span lang="en">{en}</span>
            <span className="block text-xs font-semibold text-ink-soft short:inline">
              <span className="hidden short:inline"> · </span>
              {vi}
            </span>
            {badge > 0 && (
              <span className="absolute -right-1 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ink bg-[#c2410c] px-1 text-[11px] font-extrabold leading-4 text-white">
                {badge}
                <span className="sr-only">{id === "stats" ? " điểm chưa cộng" : " món mới"}</span>
              </span>
            )}
          </button>
        ))}
      </div>
      {/* every tab keeps the room of the tallest, so the window never jumps */}
      <div className="mt-2 min-h-[min(60vh,30rem)] md:min-h-[36rem]">
        {tab === "gear" ? (
          <GearTab kit={kit} f={f} hunter={lv.lv} look={look} {...act} />
        ) : tab === "stats" ? (
          <StatsTab kit={kit} f={f} hunter={lv.lv} coins={coins} {...act} />
        ) : (
          <ItemsTab kit={kit} coins={coins} {...act} />
        )}
      </div>
    </div>
  );
}

/* ---- gear: the hunter with their slots, and the bag */

function GearTab({ kit, f, hunter, look, ...act }: { kit: Kit; f: Fighter; hunter: number; look: Look } & HeroActions) {
  const [pick, setPick] = useState<Pick>(null);
  const [filter, setFilter] = useState<Slot | "all">("all");
  const detail = useRef<HTMLDivElement>(null);
  const worn = wornPieces(kit);
  const counts = setCounts(kit);
  const show = (p: Pick) => {
    setPick(p);
    if (p?.kind === "piece" && kit.bag.some((q) => q.id === p.id && q.fresh)) act.onSeen(p.id);
    // the detail may be out of sight on a short screen
    window.requestAnimationFrame(() => {
      const el = detail.current;
      if (el && el.offsetParent) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  };
  const tapSlot = (s: DollSlot) => {
    if (s === "weapon" || s === "armor" || s === "ring") return show({ kind: "slot", slot: s });
    setFilter(s);
    const p = worn[s];
    show(p ? { kind: "piece", id: p.id } : null);
  };
  const list = kit.bag.filter((p) => filter === "all" || p.slot === filter);
  const spare = junk(kit, 1);
  const piece = pick?.kind === "piece" ? kit.bag.find((p) => p.id === pick.id) : undefined;
  const view =
    pick?.kind === "slot" ? (
      <CampSlot slot={pick.slot} kit={kit} f={f} hunter={hunter} {...act} />
    ) : piece ? (
      <PieceCard key={piece.id} p={piece} kit={kit} f={f} hunter={hunter} {...act} />
    ) : null;
  return (
    <div className="grid gap-3 md:grid-cols-[15.5rem_minmax(0,1fr)]">
      {/* on a short screen (a phone held sideways) what was tapped takes the hunter's place, beside the bag, so
          neither needs scrolling to */}
      {view && (
        <div className="hidden h-[17rem] flex-col rounded-2xl border-2 border-ink/25 bg-card p-2 pt-1 short:flex">
          <button type="button" onClick={() => setPick(null)} aria-label="Đóng, về nhân vật" className="mb-1 flex min-h-7 items-center gap-1 self-start rounded-full border-2 border-ink/40 px-2 text-xs font-bold hover:bg-sun-soft">
            ← <span lang="en">Hero</span> · Nhân vật
          </button>
          <div className="min-h-0 flex-1">{view}</div>
        </div>
      )}
      <section aria-label="Đồ đang mặc" className={view ? "short:hidden" : ""}>
        {/* the hunter in the middle, what they wear round them */}
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-1.5 rounded-2xl border-2 border-ink/20 bg-[radial-gradient(circle_at_50%_45%,#fff6d8,transparent_70%)] p-2">
          <div className="flex flex-col gap-1.5">
            <DollTile slot="helmet" kit={kit} onTap={tapSlot} pick={pick} />
            <DollTile slot="amulet" kit={kit} onTap={tapSlot} pick={pick} />
            <DollTile slot="armor" kit={kit} onTap={tapSlot} pick={pick} />
          </div>
          <div className="flex flex-col items-center">
            <FarmerPreview look={look} label="Nhân vật của bạn" />
            <button type="button" onClick={act.onOutfit} aria-label="Outfit · Thay quần áo" className="mt-1 min-h-8 whitespace-nowrap rounded-full border-2 border-ink/40 px-2.5 text-xs font-bold hover:bg-sun-soft">
              👕 <span lang="en">Outfit</span>
            </button>
          </div>
          <div className="flex flex-col gap-1.5">
            <DollTile slot="weapon" kit={kit} onTap={tapSlot} pick={pick} />
            <DollTile slot="ring" kit={kit} onTap={tapSlot} pick={pick} />
            <DollTile slot="gloves" kit={kit} onTap={tapSlot} pick={pick} />
          </div>
          <div className="col-span-3 flex justify-center">
            <DollTile slot="boots" kit={kit} onTap={tapSlot} pick={pick} />
          </div>
        </div>
        {/* the sets: how many of each are worn, and what two and four give */}
        <ul className="mt-2 space-y-1" aria-label="Bộ trang bị">
          {SETS.map((s, i) =>
            counts[i] ? (
              <li key={s.id} className="rounded-lg border-2 border-ink/15 bg-card px-2 py-1 text-xs leading-snug">
                <span className="font-bold">
                  <span lang="en">{s.en} set</span> · Bộ {s.vi} ({counts[i]}/4)
                </span>
                <span className={`block ${counts[i] >= 2 ? "font-semibold text-[#1d7a3a]" : "text-ink-soft"}`}>2: {statsLine(s.two)}</span>
                <span className={`block ${counts[i] >= 4 ? "font-semibold text-[#1d7a3a]" : "text-ink-soft"}`}>4: {statsLine(s.four)}</span>
              </li>
            ) : null,
          )}
        </ul>
        <button
          type="button"
          onClick={act.onWearBest}
          disabled={!kit.bag.length}
          className="mt-2 min-h-10 w-full rounded-full border-2 border-ink bg-[#7bd94a] px-3 text-sm font-extrabold shadow-[0_2px_0_0_var(--color-ink)] hover:brightness-105 disabled:border-ink/30 disabled:bg-card disabled:text-ink-soft disabled:shadow-none"
        >
          ✨ <span lang="en">Wear best</span> · Mặc đồ tốt nhất
        </button>
      </section>
      <section aria-label="Hành trang" className="min-w-0">
        {/* what was tapped: kept the same height whatever it shows, so nothing below it moves */}
        <div ref={detail} className="scroll-mt-2 rounded-2xl border-2 border-ink/25 bg-card p-2 md:h-[15.5rem] short:hidden" aria-live="polite">
          {view ?? (
            <div className="grid h-full min-h-[8rem] place-items-center text-center text-sm text-ink-soft">
              <p>
                <span lang="en" className="block font-bold text-ink">
                  Tap a piece to see it
                </span>
                Chạm vào một món đồ hoặc một ô quanh nhân vật để xem và mặc.
              </p>
            </div>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            🎒 <span lang="en">Bag</span> · Hành trang{" "}
            <span className={`tabular-nums ${kit.bag.length >= BAG_MAX ? "text-[#c0392b]" : "text-ink-soft"}`}>
              {kit.bag.length}/{BAG_MAX}
            </span>
          </h3>
          <div className="flex gap-1">
            <button type="button" onClick={act.onSort} disabled={kit.bag.length < 2} className="min-h-9 rounded-full border-2 border-ink/40 px-2.5 text-xs font-bold hover:bg-sun-soft disabled:opacity-40">
              ↕ <span lang="en">Sort</span>
              <span className="sr-only"> · Xếp</span>
            </button>
            <button
              type="button"
              onClick={() => {
                act.onSalvage(spare);
                setPick(null);
              }}
              disabled={!spare.length}
              title="Phân giải đồ Thường, Hiếm yếu hơn đồ đang mặc (không đụng đồ đã khoá)"
              className="min-h-9 rounded-full border-2 border-ink/40 px-2.5 text-xs font-bold hover:bg-sun-soft disabled:opacity-40"
            >
              ♻️ <span lang="en">Salvage</span> {spare.length > 0 && <span className="tabular-nums">({spare.length})</span>}
              <span className="sr-only"> đồ thừa thành đá cường hoá</span>
            </button>
          </div>
        </div>
        <div className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5" role="group" aria-label="Lọc theo ô">
          {(["all", ...SLOTS] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
              className="min-h-8 shrink-0 rounded-full border-2 border-ink/30 px-2.5 text-xs font-bold aria-pressed:border-ink aria-pressed:bg-sun"
            >
              {s === "all" ? (
                <>
                  <span lang="en">All</span> · Tất cả
                </>
              ) : (
                <>
                  {SLOT_INFO[s].emoji} <span lang="en">{SLOT_INFO[s].en}</span>
                </>
              )}
            </button>
          ))}
        </div>
        {/* the bag keeps its room: a grid of squares that scrolls inside it */}
        <div className="mt-1.5 h-[10.5rem] overflow-y-auto rounded-xl border-2 border-dashed border-ink/20 p-1.5 short:h-[11.5rem]">
          {list.length ? (
            <div className="grid grid-cols-[repeat(auto-fill,3rem)] gap-1.5">
              {list.map((p) => (
                <PieceTile key={p.id} p={p} worn={isWorn(kit, p.id)} selected={pick?.kind === "piece" && pick.id === p.id} onClick={() => show({ kind: "piece", id: p.id })} />
              ))}
            </div>
          ) : (
            <p className="grid h-full place-items-center px-2 text-center text-sm text-ink-soft">
              {kit.bag.length ? "Không có món nào ở ô này." : "Túi trống. Săn quái ngoài rừng, bãi biển (trùm luôn rơi đồ) hoặc mua Rương ở tab Vật phẩm."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

/** a stat list in a line: "+15 Health, +6% Attack" */
function statsLine(s: Stats) {
  return STAT_IDS.filter((id) => s[id])
    .map((id) => `${statText(id, s[id]!)} ${STAT_INFO[id].vi}`)
    .join(", ");
}

/** a slot round the hunter: what is worn there (or the slot's mark, dimmed), a tap to see it */
function DollTile({ slot, kit, onTap, pick }: { slot: DollSlot; kit: Kit; onTap: (s: DollSlot) => void; pick: Pick }) {
  const base = "relative grid size-[3.25rem] place-items-center rounded-lg border-[2.5px]";
  if (slot === "weapon" || slot === "armor" || slot === "ring") {
    const sel = pick?.kind === "slot" && pick.slot === slot;
    const name = slot === "weapon" ? weaponName(kit.weapon, kit.tier).en : slot === "armor" ? (kit.armor ? armorById(kit.armor).en : null) : kit.ring ? ringById(kit.ring).en : null;
    const label = slot === "weapon" ? "Weapon · Vũ khí" : slot === "armor" ? "Armor · Giáp" : "Ring · Nhẫn";
    return (
      <button
        type="button"
        onClick={() => onTap(slot)}
        aria-pressed={sel}
        aria-label={`${label}: ${name ?? "trống"}`}
        title={label}
        className={`${base} ${name ? "border-ink bg-card" : "border-dashed border-ink/35 bg-card/60"} ${sel ? "outline outline-[3px] outline-offset-1 outline-ink" : ""}`}
      >
        {slot === "weapon" ? (
          <PlusWeaponIcon id={kit.weapon} tier={kit.tier} plus={plusOf(kit, kit.weapon, kit.tier)} size={38} />
        ) : (
          <span aria-hidden className={`text-[1.6rem] leading-none ${name ? "" : "opacity-30 grayscale"}`}>
            {slot === "armor" ? (kit.armor ? armorById(kit.armor).emoji : "🦺") : kit.ring ? ringById(kit.ring).emoji : "💍"}
          </span>
        )}
      </button>
    );
  }
  const p = wornPieces(kit)[slot];
  const info = SLOT_INFO[slot];
  if (p) return <PieceTile key={p.id} p={p} worn selected={pick?.kind === "piece" && pick.id === p.id} onClick={() => onTap(slot)} size="lg" />;
  return (
    <button type="button" onClick={() => onTap(slot)} aria-label={`${info.en} · ${info.vi}: trống`} title={`${info.en} · ${info.vi}`} className={`${base} border-dashed border-ink/35 bg-card/60`}>
      <span aria-hidden className="text-[1.5rem] leading-none opacity-30 grayscale">
        {info.emoji}
      </span>
      <span aria-hidden className="absolute bottom-0 text-[9px] font-bold leading-3 text-ink-soft">
        {info.vi}
      </span>
    </button>
  );
}

/** a piece seen close: its name in its colour, its stats against the one worn in its slot, and what can be done with it */
function PieceCard({ p, kit, f, hunter, onEquip, onUnequip, onLock, onSalvage }: { p: Piece; kit: Kit; f: Fighter; hunter: number } & HeroActions) {
  const name = pieceName(p);
  const set = SETS[p.set];
  const wearing = isWorn(kit, p.id);
  const other = wornPieces(kit)[p.slot];
  const vs = !wearing && other ? other : undefined;
  // the combat power with it on (or, worn, with it off)
  const now = combatPower(f);
  const then = combatPower(fighterOf(wearing ? unequip(kit, p.slot) : equip(kit, p.id), hunter));
  const diff = wearing ? now - then : then - now;
  const ids = STAT_IDS.filter((id) => p.stats[id] || vs?.stats[id]);
  return (
    <div className="gear-reveal @container flex h-full flex-col">
      {/* on a short screen the buttons come before the stats, so Equip is in sight without scrolling */}
      <div className="flex items-start gap-2 short:order-1">
        <PieceTile p={p} worn={wearing} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-extrabold leading-tight" style={{ color: RARITY[p.rarity].color }}>
            <span lang="en">{name.en}</span>
          </p>
          <p className="truncate text-xs font-semibold text-ink-soft">
            {name.vi} · <span lang="en">{RARITY[p.rarity].en}</span> {RARITY[p.rarity].vi !== RARITY[p.rarity].en && `(${RARITY[p.rarity].vi})`} · Lv {p.lv}
          </p>
          <p className="text-xs text-ink-soft">
            {SLOT_INFO[p.slot].emoji} <span lang="en">{SLOT_INFO[p.slot].en}</span> · <span lang="en">{set.en} set</span>
          </p>
        </div>
        <span className={`shrink-0 rounded-lg border-2 px-1.5 py-0.5 text-center text-xs font-extrabold leading-tight ${diff > 0 ? "border-[#1d7a3a] text-[#1d7a3a]" : diff < 0 ? "border-[#c0392b] text-[#c0392b]" : "border-ink/30 text-ink-soft"}`}>
          <span className="block text-[9px] uppercase tracking-wide">Lực chiến</span>
          {wearing ? `+${diff}` : `${diff > 0 ? "▲ +" : diff < 0 ? "▼ " : ""}${diff}`}
        </span>
      </div>
      {/* its stats, and against the one worn */}
      <ul className="mt-1.5 grid flex-1 grid-cols-1 content-start gap-x-3 text-sm @sm:grid-cols-2 short:order-3" aria-label="Chỉ số">
        {ids.map((id) => {
          const mine = p.stats[id] ?? 0;
          const d = vs ? Math.round((mine - (vs.stats[id] ?? 0)) * 10) / 10 : 0;
          return (
            <li key={id} className="flex items-baseline justify-between gap-1 border-b border-ink/10 py-px">
              <span className="truncate">
                <span lang="en">{STAT_INFO[id].en}</span> <span className="text-xs text-ink-soft">· {STAT_INFO[id].vi}</span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">
                {mine ? statText(id, mine) : "—"}
                {vs && d !== 0 && <span className={`ml-1 text-xs ${d > 0 ? "text-[#1d7a3a]" : "text-[#c0392b]"}`}>{d > 0 ? `▲${d}` : `▼${Math.abs(d)}`}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-1.5 flex flex-wrap gap-1.5 short:order-2">
        <button
          type="button"
          onClick={() => (wearing ? onUnequip(p.slot) : onEquip(p.id))}
          className={`min-h-10 flex-1 whitespace-nowrap rounded-full border-2 border-ink px-3 text-sm font-extrabold shadow-[0_2px_0_0_var(--color-ink)] ${wearing ? "bg-card hover:bg-sun-soft" : "bg-[#7bd94a] hover:brightness-105"}`}
        >
          {wearing ? (
            <>
              <span lang="en">Take off</span> · Tháo
            </>
          ) : (
            <>
              <span lang="en">Equip</span> · Mặc
            </>
          )}
        </button>
        <button type="button" onClick={() => onLock(p.id)} aria-pressed={!!p.locked} aria-label={p.locked ? "Mở khoá" : "Khoá (không bị phân giải)"} title={p.locked ? "Mở khoá" : "Khoá: không bị phân giải"} className="min-h-10 min-w-10 rounded-full border-2 border-ink/50 px-2 text-sm hover:bg-sun-soft aria-pressed:border-ink aria-pressed:bg-sun">
          {p.locked ? "🔒" : "🔓"}
        </button>
        <button
          type="button"
          onClick={() => onSalvage([p.id])}
          disabled={!canSalvage(kit, p)}
          aria-label={`Phân giải thành ${salvageValue(p)} đá cường hoá`}
          className="min-h-10 rounded-full border-2 border-ink/50 px-2.5 text-sm font-bold hover:bg-sun-soft disabled:opacity-40"
        >
          ♻️ +{salvageValue(p)} 💎
        </button>
      </div>
    </div>
  );
}

/** the camp's slots: the weapons, armour or rings owned, a tap to take one up (or off) */
function CampSlot({ slot, kit, f, hunter, onChoose, onWearArmor, onWearRing }: { slot: "weapon" | "armor" | "ring"; kit: Kit; f: Fighter; hunter: number } & HeroActions) {
  const now = combatPower(f);
  const powerWith = (k: Kit) => combatPower(fighterOf(k, hunter)) - now;
  const row = (key: string, icon: ReactNode, title: string, sub: string, on: boolean, d: number, onClick: () => void, label: string) => (
    <li key={key}>
      <button
        type="button"
        onClick={onClick}
        disabled={on}
        aria-label={label}
        className={`flex w-full items-center gap-2 rounded-xl border-2 px-2 py-1 text-left ${on ? "border-ink bg-[#e6f8d8]" : "border-ink/25 bg-card hover:bg-sun-soft"}`}
      >
        {icon}
        <span className="min-w-0 flex-1">
          <span lang="en" className="block truncate text-sm font-bold leading-tight">
            {title}
          </span>
          <span className="block truncate text-xs text-ink-soft">{sub}</span>
        </span>
        <span className={`shrink-0 text-xs font-extrabold ${on ? "" : d > 0 ? "text-[#1d7a3a]" : d < 0 ? "text-[#c0392b]" : "text-ink-soft"}`}>{on ? "✓" : `${d > 0 ? "▲ +" : d < 0 ? "▼ " : ""}${d}`}</span>
      </button>
    </li>
  );
  if (slot === "weapon") {
    const owned = WEAPONS.flatMap((w) => TIERS.filter((t) => countOf(kit.gear, w.id, t) > 0).map((t) => [w.id, t] as const));
    return (
      <div className="flex h-full flex-col">
        <p className="text-sm font-bold">
          ⚔️ <span lang="en">Weapon</span> · Vũ khí <span className="font-semibold text-ink-soft">(mua thêm ở lều thợ săn ⛺, tiệm rèn)</span>
        </p>
        <ul className="mt-1 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {owned.map(([id, t]) => {
            const on = kit.weapon === id && kit.tier === t;
            const plus = plusOf(kit, id, t);
            return row(`${id}-${t}`, <PlusWeaponIcon id={id} tier={t} plus={plus} size={32} />, `${weaponName(id, t).en}${plus ? ` +${plus}` : ""} ${tierStars(t)}`, `${weaponName(id, t).vi} · ${STYLE[id].vi}`, on, powerWith({ ...kit, weapon: id, tier: t }), () => onChoose(id, t), `${weaponName(id, t).en} ${tierStars(t)}${on ? ", đang cầm" : ", cầm"}`);
          })}
        </ul>
      </div>
    );
  }
  const isArmor = slot === "armor";
  const have = isArmor ? ARMORS.filter((a) => kit.armors.includes(a.id)) : RINGS.filter((r) => kit.rings.includes(r.id));
  const wornId = isArmor ? kit.armor : kit.ring;
  return (
    <div className="flex h-full flex-col">
      <p className="text-sm font-bold">
        {isArmor ? "🦺" : "💍"} <span lang="en">{isArmor ? "Armor" : "Ring"}</span> · {isArmor ? "Giáp" : "Nhẫn"}
      </p>
      {have.length ? (
        <ul className="mt-1 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {have.map((a) => {
            const on = wornId === a.id;
            const k = isArmor ? { ...kit, armor: a.id as ArmorId } : { ...kit, ring: a.id as RingId };
            return row(a.id, <span className="grid size-8 place-items-center text-2xl" aria-hidden>{a.emoji}</span>, a.en, `${a.vi} · ${a.does}`, on, powerWith(k), () => (isArmor ? onWearArmor(a.id as ArmorId) : onWearRing(a.id as RingId)), `${a.en}${on ? ", đang mặc" : ", mặc"}`);
          })}
        </ul>
      ) : (
        <p className="mt-2 flex-1 text-sm text-ink-soft">Chưa có. Mua ở lều thợ săn ⛺ hoặc tiệm rèn, tab Giáp, nhẫn.</p>
      )}
      {wornId && (
        <button type="button" onClick={() => (isArmor ? onWearArmor(null) : onWearRing(null))} className="mt-1.5 min-h-10 rounded-full border-2 border-ink/50 px-3 text-sm font-bold hover:bg-sun-soft">
          <span lang="en">Take off</span> · Tháo
        </button>
      )}
    </div>
  );
}

/* ---- stats and points */

function StatsTab({ kit, f, hunter, coins, onAttr, onResetAttrs }: { kit: Kit; f: Fighter; hunter: number; coins: number } & HeroActions) {
  const pts = points(kit, hunter);
  const parts = bonusParts(kit, hunter);
  const ranged = STYLE[f.weapon].ranged;
  const rows: [string, string, string, string][] = [
    ["❤️", "Health", "Máu", String(f.maxHp)],
    ["🔷", "Mana", "Năng lượng", `${f.maxMp} · +${f.mpRegen.toFixed(1)}/s`],
    ["🗡️", "Damage", "Sát thương mỗi đòn", String(Math.round(f.atk * (ranged ? STYLE[f.weapon].dmg : 1)))],
    ["⚡", "Attack speed", "Tốc đánh", `${(1 / (f.every * (ranged ? f.pace : 1))).toFixed(2)}/s`],
    ["💥", "Crit chance", "Chí mạng (x2)", pct(Math.min(1, f.crit), 1)],
    ["🛡️", "Defense", "Giảm sát thương", pct(Math.max(0, 1 - f.guard))],
    ["🍃", "Dodge", "Né đòn", pct(f.dodge, 1)],
    ["🌀", "Skill power", "Sức chiêu", `+${Math.round(((1 + (f.bonus.atk ?? 0) / 100) * (1 + (f.bonus.skill ?? 0) / 100) - 1) * 100)}%`],
    ["🪙", "Coin find", "Thêm xu", `+${pct(f.coins - 1)}`],
    ["📘", "XP gain", "Thêm kinh nghiệm", `+${pct(f.xpMul - 1)}`],
  ];
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section aria-label="Điểm chỉ số">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            ⭐ <span lang="en">Points</span> · Điểm chỉ số
          </h3>
          <span className={`rounded-full border-2 px-2 text-sm font-extrabold tabular-nums ${pts.free ? "border-ink bg-sun" : "border-ink/25 text-ink-soft"}`}>
            {pts.free} <span className="text-xs font-semibold">còn lại</span>
          </span>
        </div>
        <ul className="mt-1.5 space-y-1.5">
          {ATTR_IDS.map((id) => {
            const a = ATTRS[id];
            return (
              <li key={id} className="flex items-center gap-2 rounded-xl border-2 border-ink/20 bg-card px-2 py-1.5">
                <span aria-hidden className="text-xl">
                  {a.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-tight">
                    <span lang="en">{a.en}</span> <span className="font-semibold text-ink-soft">· {a.vi}</span>
                  </span>
                  <span className="block text-xs text-ink-soft">mỗi điểm {statsLine(a.gives)}</span>
                </span>
                <button type="button" onClick={() => onAttr(id, -1)} disabled={!kit.attrs[id]} aria-label={`Bớt một điểm ${a.vi}`} className="grid size-9 place-items-center rounded-full border-2 border-ink/50 text-lg font-extrabold hover:bg-sun-soft disabled:opacity-30">
                  −
                </button>
                <span className="w-7 text-center font-display text-lg font-extrabold tabular-nums" aria-label={`${kit.attrs[id]} điểm`}>
                  {kit.attrs[id]}
                </span>
                <button type="button" onClick={() => onAttr(id, 1)} disabled={!pts.free} aria-label={`Thêm một điểm ${a.vi}`} className="grid size-9 place-items-center rounded-full border-2 border-ink bg-sun text-lg font-extrabold shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft disabled:border-ink/30 disabled:bg-card disabled:shadow-none disabled:opacity-40">
                  +
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-soft">
          <span>
            Mỗi cấp thợ săn +{POINTS_PER_LEVEL} điểm · đã cộng {pts.spent}/{pts.total}
          </span>
          <button type="button" onClick={onResetAttrs} disabled={!pts.spent || coins < RESET_COST} className="min-h-9 shrink-0 rounded-full border-2 border-ink/50 px-2.5 font-bold text-ink hover:bg-sun-soft disabled:opacity-40">
            ↺ <span lang="en">Reset</span> · 🪙 {RESET_COST}
          </button>
        </div>
      </section>
      <section aria-label="Chỉ số chiến đấu">
        <h3 className="text-sm font-bold">
          📊 <span lang="en">Stats</span> · Chỉ số
        </h3>
        <dl className="mt-1.5 divide-y divide-ink/10 rounded-xl border-2 border-ink/20 bg-card px-2">
          {rows.map(([icon, en, vi, v]) => (
            <div key={en} className="flex items-baseline justify-between gap-2 py-1">
              <dt className="min-w-0 truncate text-sm">
                <span aria-hidden>{icon}</span> <span lang="en">{en}</span> <span className="text-xs text-ink-soft">· {vi}</span>
              </dt>
              <dd className="shrink-0 font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-1.5 text-xs leading-snug text-ink-soft">
          Từ đồ: {statsLine(parts.gear) || "chưa có"}
          {statsLine(parts.sets) && ` · Từ bộ: ${statsLine(parts.sets)}`}
        </p>
      </section>
    </div>
  );
}

/* ---- everything else carried, and the gear chest */

function ItemsTab({ kit, coins, onChest, onBuyPotion }: { kit: Kit; coins: number } & HeroActions) {
  const [got, setGot] = useState<Piece | null>(null);
  const cell = "flex items-center gap-2 rounded-xl border-2 border-ink/20 bg-card px-2 py-1.5";
  const weapons = WEAPONS.flatMap((w) => TIERS.filter((t) => countOf(kit.gear, w.id, t) > 0).map((t) => ({ id: w.id, t, n: countOf(kit.gear, w.id, t) })));
  return (
    <div className="space-y-3">
      {/* the gear chest: a piece at the hunter's level, rarer than a monster's */}
      <section aria-label={CHEST.vi} className="flex items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-[linear-gradient(135deg,#fff1c2,#ffd98a)] p-2.5 shadow-[0_3px_0_0_var(--color-ink)]">
        <div className="grid size-16 shrink-0 place-items-center">
          {got ? (
            <span key={got.id} className="gear-reveal">
              <PieceTile p={got} size="lg" />
            </span>
          ) : (
            <span aria-hidden className="text-5xl">
              🎁
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-tight">
            <span lang="en">{CHEST.en}</span> <span className="font-semibold text-ink-soft">· {CHEST.vi}</span>
          </p>
          <p className="h-8 text-xs leading-4 text-ink-soft">
            {got ? (
              <span style={{ color: RARITY[got.rarity].color }} className="font-bold">
                {RARITY[got.rarity].vi}: {pieceName(got).en} · {pieceName(got).vi}! Xem ở tab Trang bị.
              </span>
            ) : (
              "Một món đồ theo cấp thợ săn, dễ ra Hiếm, Sử thi hơn quái rơi."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setGot(onChest())}
          disabled={kit.bag.length >= BAG_MAX}
          className={`min-h-11 shrink-0 rounded-full border-2 border-ink px-3 text-sm font-extrabold shadow-[0_2px_0_0_var(--color-ink)] disabled:border-ink/30 disabled:bg-card disabled:text-ink-soft disabled:shadow-none ${coins >= CHEST.price ? "bg-sun hover:bg-sun-soft" : "bg-card"}`}
        >
          {kit.bag.length >= BAG_MAX ? "Túi đầy" : `🪙 ${CHEST.price}`}
        </button>
      </section>
      <section aria-label="Thuốc và nguyên liệu">
        <h3 className="text-sm font-bold">
          🧪 <span lang="en">Potions & materials</span> · Thuốc, nguyên liệu
        </h3>
        <ul className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {(["hp", "mp"] as const).map((id) => (
            <li key={id} className={cell}>
              <span aria-hidden className="grid size-8 place-items-center text-2xl">
                {POTIONS[id].emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span lang="en" className="block truncate text-sm font-bold capitalize leading-tight">
                  {POTIONS[id].en}
                </span>
                <span className="block text-xs text-ink-soft">
                  {POTIONS[id].vi} · phím {id === "hp" ? "Q" : "X"}
                </span>
              </span>
              <span className="font-extrabold tabular-nums">
                {kit.potions[id]}/{POTION_MAX}
              </span>
              <button type="button" onClick={() => onBuyPotion(id)} disabled={kit.potions[id] >= POTION_MAX} aria-label={`Mua ${POTIONS[id].vi}, ${POTIONS[id].price} xu`} className="min-h-9 rounded-full border-2 border-ink/50 px-2 text-xs font-bold hover:bg-sun-soft disabled:opacity-40">
                +🪙{POTIONS[id].price}
              </button>
            </li>
          ))}
          {MAT_IDS.map((id) => (
            <li key={id} className={cell}>
              <span className="grid size-8 place-items-center">
                <MatIcon id={id} size={24} />
              </span>
              <span className="min-w-0 flex-1">
                <span lang="en" className="block truncate text-sm font-bold leading-tight">
                  {MATS[id].en}
                </span>
                <span className="block truncate text-xs text-ink-soft">{MATS[id].vi}</span>
              </span>
              <span className="font-extrabold tabular-nums">×{kit.mats[id]}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Vũ khí, giáp, nhẫn">
        <h3 className="text-sm font-bold">
          ⚔️ <span lang="en">Weapons, armor, rings</span> · Vũ khí, giáp, nhẫn
        </h3>
        <ul className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {weapons.map(({ id, t, n }) => (
            <li key={`${id}-${t}`} className={cell}>
              <PlusWeaponIcon id={id} tier={t} plus={plusOf(kit, id, t)} size={32} />
              <span className="min-w-0 flex-1">
                <span lang="en" className="block truncate text-sm font-bold capitalize leading-tight">
                  {weaponName(id, t).en} {plusOf(kit, id, t) > 0 && `+${plusOf(kit, id, t)}`}
                </span>
                <span className="block truncate text-xs text-ink-soft">
                  {weaponName(id, t).vi} <span className="text-[#a86f00]">{tierStars(t)}</span>
                  {kit.weapon === id && kit.tier === t && " · đang cầm"}
                </span>
              </span>
              <span className="font-extrabold tabular-nums">×{n}</span>
            </li>
          ))}
          {ARMORS.filter((a) => kit.armors.includes(a.id)).map((a) => (
            <li key={a.id} className={cell}>
              <span aria-hidden className="grid size-8 place-items-center text-2xl">
                {a.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span lang="en" className="block truncate text-sm font-bold capitalize leading-tight">
                  {a.en}
                </span>
                <span className="block truncate text-xs text-ink-soft">
                  {a.vi}
                  {kit.armor === a.id && " · đang mặc"}
                </span>
              </span>
            </li>
          ))}
          {RINGS.filter((r) => kit.rings.includes(r.id)).map((r) => (
            <li key={r.id} className={cell}>
              <span aria-hidden className="grid size-8 place-items-center text-2xl">
                {r.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span lang="en" className="block truncate text-sm font-bold capitalize leading-tight">
                  {r.en}
                </span>
                <span className="block truncate text-xs text-ink-soft">
                  {r.vi}
                  {kit.ring === r.id && " · đang đeo"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
