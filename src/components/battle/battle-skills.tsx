"use client";

/**
 * The skills at the wood's edge: each skill of a weapon raised a level at a time with the farm's coins, up to five.
 * Each level hits harder and comes back sooner; at levels 3 and 5 the skill grows a step.
 */
import { useState } from "react";
import { KITS, SKILL_MAX, SKILL_UP, WEAPONS, skillById, weaponName, type SkillId, type WeaponId } from "@/content/battle";
import { canLevel, hasWeapon, skillLevel, type Kit } from "@/lib/battle-gear";
import { WeaponIcon } from "./battle-forge";

/** the coins the next level of a skill costs, or null at the top */
export const nextCost = (kit: Kit, id: SkillId) => (canLevel(kit, id) ? SKILL_UP.cost[skillLevel(kit, id) + 1] : null);

/** whether any skill of a weapon can be raised now */
export const canRaiseAny = (kit: Kit, coins: number, w: WeaponId) =>
  KITS[w].some((id) => {
    const c = nextCost(kit, id);
    return c !== null && coins >= c;
  });

/** what the next level adds, in a few words */
function nextGain(lv: number) {
  const grows = lv + 1 === 3 || lv + 1 === 5;
  return {
    en: `+${Math.round(SKILL_UP.dmg * 100)}% damage · ${grows ? "grows bigger!" : "faster"}`,
    vi: grows ? "to hơn" : "hồi nhanh hơn",
  };
}

export function SkillsPanel({ kit, coins, weapon, onLevel }: { kit: Kit; coins: number; weapon: WeaponId; onLevel: (id: SkillId) => void }) {
  const owned = WEAPONS.filter((w) => hasWeapon(kit.gear, w.id));
  const [open, setOpen] = useState<WeaponId>(owned.some((w) => w.id === weapon) ? weapon : owned[0].id);
  return (
    <div className="mt-2 space-y-2">
      <p className="text-sm">
        🌀 <span lang="en">Level up your skills (max {SKILL_MAX}).</span> <span className="text-ink-soft">(nâng cấp chiêu)</span>
        <span className="block">
          <span lang="en">You have</span> <strong>{coins} xu</strong>
        </span>
      </p>
      {owned.length > 1 && (
        <div role="group" aria-label="Chọn vũ khí" className="flex gap-1.5">
          {owned.map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={open === w.id}
              aria-label={`${weaponName(w.id, 1).en} (${weaponName(w.id, 1).vi})`}
              onClick={() => setOpen(w.id)}
              className="relative grid size-12 place-items-center rounded-xl border-2 border-ink/25 bg-card aria-pressed:border-ink aria-pressed:bg-sun-soft"
            >
              <WeaponIcon id={w.id} />
              {canRaiseAny(kit, coins, w.id) && <span aria-hidden className="absolute right-0.5 top-0.5 size-2.5 rounded-full border border-ink bg-[#ff6b5e]" />}
            </button>
          ))}
        </div>
      )}
      <ul className="space-y-1.5">
        {KITS[open].map((id, k) => {
          const sk = skillById(id);
          const lv = skillLevel(kit, id);
          const cost = nextCost(kit, id);
          const gain = nextGain(lv);
          return (
            <li key={id} className={`flex items-center gap-2 rounded-xl border-2 border-ink/20 p-1.5 ${sk.ult ? "bg-sun-soft/60" : "bg-card"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- an 80-pixel sprite shown small, nothing to optimise */}
              <img src={`/battle/skill-${id}.png`} alt="" aria-hidden width={40} height={40} className="size-10 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold leading-tight">
                  {k + 1} · <span lang="en">{sk.en}</span> <span className="text-xs font-semibold text-ink-soft">· {sk.vi}</span>
                </span>
                <span className="mt-0.5 flex items-center gap-0.5" role="img" aria-label={`Cấp ${lv}/${SKILL_MAX}`}>
                  {Array.from({ length: SKILL_MAX }, (_, i) => (
                    <span key={i} className={`size-2.5 rounded-full border border-ink ${i < lv ? (i === 2 || i === 4 ? "bg-tangerine" : "bg-sun") : "bg-card"}`} />
                  ))}
                  <span className="ml-1 text-[11px] font-bold" lang="en">
                    Lv {lv}
                  </span>
                </span>
                {cost !== null && (
                  <span className="block text-[11px] leading-tight text-ink-soft">
                    <span lang="en">{gain.en}</span> · {gain.vi}
                  </span>
                )}
              </span>
              {cost === null ? (
                <span className="shrink-0 rounded-full border-2 border-ink bg-sun px-2.5 py-1 text-xs font-extrabold" lang="en">
                  MAX
                </span>
              ) : (
                <button
                  type="button"
                  disabled={coins < cost}
                  onClick={() => onLevel(id)}
                  aria-label={`Nâng ${sk.vi} lên cấp ${lv + 1}, ${cost} xu`}
                  className="inline-flex min-h-10 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-ink bg-sun px-2.5 text-xs font-bold leading-tight shadow-[0_2px_0_0_var(--color-ink)] disabled:opacity-40"
                >
                  <span lang="en">Level up</span>
                  <span>🪙 {cost}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
