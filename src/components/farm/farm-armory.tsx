"use client";

/**
 * The hunters' tent in the lands beyond the farm: the hunter as they stand (level, health, blow, guard), the weapon
 * taken out (any owned, at any tier), and the Monster Wood's own forge, armour and rings, and skills, all on the one
 * kit the wood keeps, paid in the farm's coins.
 */
import { useState } from "react";
import {
  WEAPONS,
  TIERS,
  skillById,
  tierStars,
  weaponName,
  type ArmorId,
  type PotionId,
  type RingId,
  type SkillId,
  type Tier,
  type WeaponId,
} from "@/content/battle";
import { countOf, type Kit } from "@/lib/battle-gear";
import { fighterOf, hunterLevel } from "@/lib/farm-hunt";
import { ForgePanel, GearPanel, WeaponIcon } from "../battle/battle-forge";
import { SkillsPanel } from "../battle/battle-skills";

type Tab = "hunter" | "forge" | "gear" | "skills";

export function ArmoryPanel({
  kit,
  coins,
  xp,
  onChoose,
  onBuy,
  onMerge,
  onPotion,
  onBuyArmor,
  onBuyRing,
  onWearArmor,
  onWearRing,
  onLevel,
}: {
  kit: Kit;
  coins: number;
  xp: number;
  onChoose: (id: WeaponId, tier: Tier) => void;
  onBuy: (id: WeaponId) => void;
  onMerge: (id: WeaponId, tier: 1 | 2) => void;
  onPotion: (id: PotionId) => void;
  onBuyArmor: (id: ArmorId) => void;
  onBuyRing: (id: RingId) => void;
  onWearArmor: (id: ArmorId | null) => void;
  onWearRing: (id: RingId | null) => void;
  onLevel: (id: SkillId) => void;
}) {
  const [tab, setTab] = useState<Tab>("hunter");
  const lv = hunterLevel(xp);
  const f = fighterOf(kit, lv.lv);
  const skill = skillById(f.skill);
  const stat = (icon: string, en: string, vi: string, v: string) => (
    <div className="rounded-xl border-2 border-ink/20 bg-card px-2 py-1.5">
      <p className="text-xs font-semibold text-ink-soft">
        {icon} <span lang="en">{en}</span> · {vi}
      </p>
      <p className="font-display text-lg font-extrabold leading-tight">{v}</p>
    </div>
  );
  return (
    <div>
      <div
        role="tablist"
        aria-label="Trại thợ săn"
        className="grid grid-cols-4 gap-1"
      >
        {(
          [
            ["hunter", "🧝", "Hunter", "Thợ săn"],
            ["forge", "🔨", "Forge", "Lò rèn"],
            ["gear", "🛡️", "Gear", "Giáp, nhẫn"],
            ["skills", "🌀", "Skills", "Chiêu"],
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
            <span className="block text-xs font-semibold text-ink-soft">
              {vi}
            </span>
          </button>
        ))}
      </div>
      {/* every tab keeps the room of the tallest, so the window never jumps */}
      <div className="min-h-[min(62vh,27rem)]">
        {tab === "hunter" ? (
          <div className="mt-3 space-y-3">
            <div>
              <p className="text-sm font-bold">
                ⚔️ <span lang="en">Hunter level</span> {lv.lv}{" "}
                <span className="font-semibold text-ink-soft">
                  · cấp thợ săn
                </span>
              </p>
              <div
                className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-card"
                role="progressbar"
                aria-label="Kinh nghiệm thợ săn"
                aria-valuemin={0}
                aria-valuemax={lv.need}
                aria-valuenow={lv.into}
              >
                <div
                  className="h-full bg-[#7c5cff]"
                  style={{ width: `${(lv.into / lv.need) * 100}%` }}
                />
              </div>
              <p className="mt-0.5 text-xs text-ink-soft">
                {lv.into}/{lv.need} XP ·{" "}
                <span lang="en">
                  Beat monsters in the forest and on the beach to level up.
                </span>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {stat("❤️", "Health", "máu", String(f.maxHp))}
              {stat("🗡️", "Attack", "sát thương", String(Math.round(f.atk)))}
              {stat(
                "🛡️",
                "Guard",
                "giảm sát thương",
                `${Math.max(0, Math.round((1 - f.guard) * 100))}%`,
              )}
              {stat(skill.emoji, skill.en, "chiêu (phím F)", `${skill.mp} 💧`)}
            </div>
            <div>
              <p className="text-sm font-bold">
                <span lang="en">Weapon in hand</span>{" "}
                <span className="font-semibold text-ink-soft">
                  · chọn vũ khí mang theo
                </span>
              </p>
              <div
                role="radiogroup"
                aria-label="Vũ khí"
                className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-5"
              >
                {WEAPONS.flatMap((w) =>
                  TIERS.filter((t) => countOf(kit.gear, w.id, t) > 0).map(
                    (t) => {
                      const on = kit.weapon === w.id && kit.tier === t;
                      return (
                        <button
                          key={`${w.id}${t}`}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => onChoose(w.id, t)}
                          className="flex min-h-16 flex-col items-center justify-center rounded-xl border-2 border-ink/25 bg-card p-1 text-center text-xs font-bold leading-tight aria-checked:border-ink aria-checked:bg-sun-soft"
                        >
                          <WeaponIcon id={w.id} tier={t} />
                          <span lang="en">{weaponName(w.id, t).en}</span>
                          {t > 1 && (
                            <span className="text-[#a86f00]">
                              {tierStars(t)}
                            </span>
                          )}
                        </button>
                      );
                    },
                  ),
                )}
              </div>
              <p className="mt-1.5 text-xs text-ink-soft">
                <span lang="en">
                  You strike by yourself when a monster is near.{" "}
                </span>
                F: {skill.en} · Q: ❤️ · X: 💧
              </p>
            </div>
          </div>
        ) : tab === "forge" ? (
          <ForgePanel
            kit={kit}
            coins={coins}
            onBuy={onBuy}
            onMerge={onMerge}
            onPotion={onPotion}
          />
        ) : tab === "gear" ? (
          <GearPanel
            kit={kit}
            coins={coins}
            onBuyArmor={onBuyArmor}
            onBuyRing={onBuyRing}
            onWearArmor={onWearArmor}
            onWearRing={onWearRing}
          />
        ) : (
          <SkillsPanel
            kit={kit}
            coins={coins}
            weapon={kit.weapon}
            onLevel={onLevel}
          />
        )}
      </div>
    </div>
  );
}
