"use client";

/**
 * The weapon shop (in the farm's smithy and the hunters' camps in the lands): the hunter as they stand, then the
 * weapons, up close or from afar, each sold at every tier outright: a tap buys it and puts it in hand, a tap on one
 * owned takes it up. Then armour and rings, potions, the skills, and the anvil (weapons struck up to +10). All on the
 * one kit the Monster Wood keeps, paid in the farm's coins.
 */
import { useState } from "react";
import { FORGE, KITS, POTIONS, POTION_MAX, TIERS, WEAPONS, skillById, tierStars, weaponName, type ArmorId, type PotionId, type RingId, type SkillId, type Tier, type WeaponId } from "@/content/battle";
import { STYLE } from "@/content/hunt";
import type { MatId } from "@/content/forge";
import { countOf, type Kit } from "@/lib/battle-gear";
import { plusOf, type Strike, type StrikeWith } from "@/lib/forge-plus";
import { SKILL_LEVEL, combatPower, fighterOf, hunterLevel, shopLevel, shopPrice } from "@/lib/farm-hunt";
import { GearPanel } from "../battle/battle-forge";
import { PlusWeaponIcon } from "./forge-icons";
import { SkillsPanel } from "../battle/battle-skills";
import { AnvilPanel } from "./farm-anvil";

export type ArmoryTab = "weapons" | "gear" | "potions" | "skills" | "anvil";

export function ArmoryPanel({
  kit,
  coins,
  xp,
  onChoose,
  onBuyTier,
  onPotion,
  onBuyArmor,
  onBuyRing,
  onWearArmor,
  onWearRing,
  onLevel,
  onStrike,
  onBuyMat,
  onSalvage,
  start = "weapons",
  onHero,
}: {
  /** the character sheet: the hunter's own gear and stat points */
  onHero?: () => void;
  kit: Kit;
  coins: number;
  xp: number;
  onChoose: (id: WeaponId, tier: Tier) => void;
  onBuyTier: (id: WeaponId, tier: Tier) => void;
  onPotion: (id: PotionId) => void;
  onBuyArmor: (id: ArmorId) => void;
  onBuyRing: (id: RingId) => void;
  onWearArmor: (id: ArmorId | null) => void;
  onWearRing: (id: RingId | null) => void;
  onLevel: (id: SkillId) => void;
  onStrike: (id: WeaponId, tier: Tier, w: StrikeWith) => Strike | null;
  onBuyMat: (id: MatId, n: number) => void;
  onSalvage: (id: WeaponId, tier: Tier) => void;
  /** the tab to open on (the anvil, from the smithy's anvil) */
  start?: ArmoryTab;
}) {
  const [tab, setTab] = useState<ArmoryTab>(start);
  const lv = hunterLevel(xp);
  const f = fighterOf(kit, lv.lv);
  return (
    <div>
      {/* the hunter: level, health, blow, guard, and the weapon in hand */}
      <div className="flex items-center gap-2 rounded-xl border-2 border-ink/20 bg-card px-2 py-1.5">
        <PlusWeaponIcon id={kit.weapon} tier={kit.tier} plus={f.plus} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight">
            ⚔️ <span lang="en">Hunter Lv {lv.lv}</span> · <span lang="en">{weaponName(kit.weapon, kit.tier).en}</span>
            {kit.tier > 1 && <span className="text-[#a86f00]"> {tierStars(kit.tier)}</span>}
            {f.plus > 0 && <span className="text-[#5b3fd6]"> +{f.plus}</span>}
          </p>
          <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ink/15" role="progressbar" aria-label="Kinh nghiệm thợ săn" aria-valuemin={0} aria-valuemax={lv.need} aria-valuenow={lv.into}>
            <div className="h-full bg-[#7c5cff]" style={{ width: `${(lv.into / lv.need) * 100}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-ink-soft">
            ❤️ {f.maxHp} · 🗡️ {Math.round(f.atk)} · 🛡️ {Math.max(0, Math.round((1 - f.guard) * 100))}% · {lv.into}/{lv.need} XP
          </p>
        </div>
        {onHero && (
          <button type="button" onClick={onHero} className="shrink-0 rounded-xl border-2 border-ink bg-[#2b1d2e] px-2 py-1 text-center text-white shadow-[0_2px_0_0_var(--color-ink)] hover:brightness-125">
            <span className="block text-[10px] font-bold leading-none text-[#ffd27a]">
              <span lang="en">Hero</span> · Nhân vật
            </span>
            <span className="font-display text-base font-extrabold tabular-nums">⚔️ {combatPower(f).toLocaleString("vi-VN")}</span>
            <span className="sr-only"> lực chiến, mở bảng nhân vật</span>
          </button>
        )}
      </div>
      <div role="tablist" aria-label="Cửa hàng vũ khí" className="mt-2 grid grid-cols-5 gap-1">
        {(
          [
            ["weapons", "⚔️", "Weapons", "Vũ khí"],
            ["gear", "🛡️", "Gear", "Giáp, nhẫn"],
            ["potions", "🧪", "Potions", "Thuốc"],
            ["skills", "🌀", "Skills", "Chiêu"],
            ["anvil", "🔨", "Anvil", "Đập đồ"],
          ] as const
        ).map(([id, icon, en, vi]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="min-h-11 rounded-xl border-2 border-ink/30 bg-card px-0.5 text-[13px] font-bold leading-tight aria-selected:border-ink aria-selected:bg-sun sm:text-sm"
          >
            {icon} <span lang="en">{en}</span>
            <span className="block text-xs font-semibold text-ink-soft">{vi}</span>
          </button>
        ))}
      </div>
      {/* every tab keeps the room of the tallest, so the window never jumps */}
      <div className="mt-2 min-h-[min(58vh,28rem)]">
        {tab === "weapons" ? (
          <div className="space-y-3">
            {([false, true] as const).map((ranged) => (
              <section key={String(ranged)} aria-label={ranged ? "Đánh xa" : "Cận chiến"}>
                <h3 className="text-sm font-bold">
                  {ranged ? "🏹" : "⚔️"} <span lang="en">{ranged ? "Ranged" : "Melee"}</span>{" "}
                  <span className="font-semibold text-ink-soft">· {ranged ? "đánh xa: bắn từ xa, an toàn hơn" : "cận chiến: phải lại gần, đánh mạnh hơn"}</span>
                </h3>
                <ul className="mt-1.5 space-y-1.5">
                  {WEAPONS.filter((w) => STYLE[w.id].ranged === ranged).map((w) => (
                    <WeaponRow key={w.id} id={w.id} kit={kit} coins={coins} hunter={lv.lv} onChoose={onChoose} onBuyTier={onBuyTier} />
                  ))}
                </ul>
              </section>
            ))}
            <p className="text-xs text-ink-soft">
              <span lang="en">Tap to buy and hold it at once.</span> Bấm để mua và cầm ngay; vũ khí đã có thì bấm để cầm. Đánh: Space/J hoặc nút ⚔️ · Chiêu: 1, 2, 3 · Tuyệt chiêu: 4 khi đầy nộ.
            </p>
          </div>
        ) : tab === "gear" ? (
          <GearPanel kit={kit} coins={coins} onBuyArmor={onBuyArmor} onBuyRing={onBuyRing} onWearArmor={onWearArmor} onWearRing={onWearRing} />
        ) : tab === "potions" ? (
          <ul className="space-y-1.5">
            {(["hp", "mp"] as const).map((id) => {
              const p = POTIONS[id];
              const full = kit.potions[id] >= POTION_MAX;
              const short = coins < p.price;
              return (
                <li key={id} className="flex items-center gap-2 rounded-xl border-2 border-ink/25 bg-card px-2 py-2">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center text-2xl">
                    {p.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-tight">
                      <span lang="en">{p.en}</span> <span className="font-semibold text-ink-soft">· {p.vi}</span>
                    </span>
                    <span className="block text-xs text-ink-soft">
                      <span lang="en">{p.does}</span> · phím {id === "hp" ? "Q" : "X"} · có {kit.potions[id]}/{POTION_MAX}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onPotion(id)}
                    disabled={full}
                    className={`min-h-10 shrink-0 rounded-full border-2 border-ink px-3 text-sm font-extrabold disabled:border-ink/30 disabled:bg-card disabled:text-ink-soft ${short ? "bg-card" : "bg-sun shadow-[0_2px_0_0_var(--color-ink)]"}`}
                  >
                    {full ? "Đầy" : `🪙 ${p.price}`}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : tab === "skills" ? (
          <SkillsPanel kit={kit} coins={coins} weapon={kit.weapon} onLevel={onLevel} />
        ) : (
          <AnvilPanel kit={kit} coins={coins} onStrike={onStrike} onBuyMat={onBuyMat} onSalvage={onSalvage} />
        )}
      </div>
    </div>
  );
}

/** how fast a weapon strikes, in words */
const pace = (every: number) => (every <= 0.5 ? "nhanh" : every <= 0.62 ? "vừa" : "chậm");

/** a weapon in the shop: what it is and does, its skills, and each of its tiers to buy (and hold) or take up */
function WeaponRow({ id, kit, coins, hunter, onChoose, onBuyTier }: { id: WeaponId; kit: Kit; coins: number; hunter: number; onChoose: (id: WeaponId, tier: Tier) => void; onBuyTier: (id: WeaponId, tier: Tier) => void }) {
  const style = STYLE[id];
  const owned = (t: Tier) => countOf(kit.gear, id, t) > 0;
  const best = ([3, 2, 1] as Tier[]).find(owned) ?? 1;
  const holding = kit.weapon === id;
  const f = fighterOf({ ...kit, weapon: id, tier: best }, hunter);
  const skills = KITS[id].map(skillById);
  return (
    <li className={`rounded-xl border-2 px-2 py-1.5 ${holding ? "border-ink bg-sun-soft" : "border-ink/25 bg-card"}`}>
      <div className="flex items-center gap-2">
        <PlusWeaponIcon id={id} tier={best} plus={plusOf(kit, id, best)} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight">
            <span lang="en">{weaponName(id, 1).en}</span> <span className="font-semibold text-ink-soft">· {weaponName(id, 1).vi}</span>
          </p>
          <p className="text-xs leading-snug text-ink-soft">
            {style.vi} · 🗡️ {Math.round(f.atk * (style.ranged ? style.dmg : 1))} · {pace(f.every * (style.ranged ? f.pace : 1))} · tầm {style.ranged ? style.range : f.reach}
          </p>
          <p className="text-xs leading-snug" title={skills.map((s) => `${s.en}: ${s.say}`).join("\n")}>
            {skills.map((s, k) => (
              <span key={s.id} className={hunter >= SKILL_LEVEL[k] ? "" : "opacity-40"}>
                {s.emoji}
                <span lang="en" className="sr-only">
                  {s.en}
                </span>{" "}
              </span>
            ))}
            <span className="text-ink-soft">chiêu</span>
          </p>
        </div>
      </div>
      <div className="mt-1.5 grid grid-cols-3 gap-1">
        {TIERS.map((t) => {
          const have = owned(t);
          const inHand = holding && kit.tier === t;
          const need = shopLevel(t);
          const locked = !have && hunter < need;
          const price = shopPrice(FORGE.buy[id], t);
          const short = !have && coins < price;
          const name = weaponName(id, t).en;
          return (
            <button
              key={t}
              type="button"
              disabled={inHand || locked}
              onClick={() => (have ? onChoose(id, t) : onBuyTier(id, t))}
              aria-label={`${name} ${tierStars(t)}: ${inHand ? "đang cầm" : have ? "cầm" : locked ? `mở ở cấp thợ săn ${need}` : `mua và cầm, ${price} xu`}`}
              className={`flex min-h-10 flex-col items-center justify-center rounded-lg border-2 px-1 text-xs font-extrabold leading-tight ${
                inHand
                  ? "border-ink bg-[#7bd94a]"
                  : locked
                    ? "border-ink/20 bg-card text-ink-soft"
                    : have
                      ? "border-ink bg-card shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft"
                      : short
                        ? "border-ink/60 bg-card"
                        : "border-ink bg-sun shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft"
              }`}
            >
              <span className="text-[#a86f00]">
                {tierStars(t)}
                {have && plusOf(kit, id, t) > 0 && <span className="text-[#5b3fd6]"> +{plusOf(kit, id, t)}</span>}
              </span>
              <span>{inHand ? "✓ Đang cầm" : have ? "Cầm · Hold" : locked ? `🔒 Lv ${need}` : `🪙 ${price}`}</span>
            </button>
          );
        })}
      </div>
    </li>
  );
}
