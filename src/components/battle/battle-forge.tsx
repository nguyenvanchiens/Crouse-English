"use client";

/**
 * The forge at the wood's edge: weapons of the first tier to buy, two of a kind forged into one of the next tier,
 * and potions to carry into the fight. Paid in the farm's coins.
 */
import { Coins } from "lucide-react";
import { FORGE, POTIONS, POTION_MAX, TIERS, WEAPONS, tierStars, weaponName, type PotionId, type Tier, type WeaponId } from "@/content/battle";
import { canAddPotion, canMerge, countOf, hasWeapon, type Kit } from "@/lib/battle-gear";
import { speak } from "@/lib/speech";

/** a weapon's drawn icon at its tier (32 pixels, kept crisp at whole multiples) */
export function WeaponIcon({ id, tier = 1, size = 32, className = "" }: { id: WeaponId; tier?: Tier; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a 32-pixel sprite, nothing to optimise
  return <img src={`/battle/weapon-${id}${tier > 1 ? `-${tier}` : ""}.png`} alt="" width={size} height={size} className={`shrink-0 [image-rendering:pixelated] ${className}`} />;
}

const chip = "inline-flex min-h-9 items-center gap-1 rounded-full border-2 border-ink px-2.5 text-xs font-bold disabled:opacity-50";

export function ForgePanel({
  kit,
  coins,
  onBuy,
  onMerge,
  onPotion,
}: {
  kit: Kit;
  coins: number;
  onBuy: (id: WeaponId) => void;
  onMerge: (id: WeaponId, tier: 1 | 2) => void;
  onPotion: (id: PotionId) => void;
}) {
  return (
    <div className="mt-2 space-y-3">
      <p className="text-sm">
        Hai vũ khí giống nhau cùng bậc rèn thành <strong>một vũ khí bậc trên</strong>: mạnh hơn, đánh nhanh hơn, hình khác hẳn, và kỹ năng vũ khí mạnh hơn. Rương báu trong rừng cũng
        rơi vũ khí. Bạn có <strong>{coins} xu</strong>.
      </p>
      <ul className="grid gap-2">
        {WEAPONS.map((w) => {
          const have = hasWeapon(kit.gear, w.id);
          return (
            <li key={w.id} className="rounded-2xl border-2 border-ink/25 bg-card p-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  {TIERS.map((t) => {
                    const n = countOf(kit.gear, w.id, t);
                    return (
                      <span key={t} className={`relative rounded-lg border-2 ${n ? "border-ink bg-sun-soft" : "border-ink/15 bg-ink/5"} p-0.5`} title={`${weaponName(w.id, t).en}: ${n}`}>
                        <WeaponIcon id={w.id} tier={t} className={n ? "" : "opacity-30 grayscale"} />
                        <span aria-hidden className="absolute -bottom-1.5 -right-1.5 rounded-full border-2 border-ink bg-card px-1 text-[10px] font-extrabold leading-tight">
                          {n}
                        </span>
                      </span>
                    );
                  })}
                </div>
                <div className="min-w-0 flex-1 basis-32">
                  <p className="text-sm font-bold">
                    <span lang="en">{weaponName(w.id, 1).en}</span> <span className="font-semibold text-ink-soft">· {weaponName(w.id, 1).vi}</span>
                  </p>
                  <p className="text-xs text-ink-soft">
                    {TIERS.map((t) => (
                      <span key={t}>
                        {t > 1 && " → "}
                        <span lang="en">{weaponName(w.id, t).en}</span> {countOf(kit.gear, w.id, t) ? `(${countOf(kit.gear, w.id, t)})` : ""}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    speak(weaponName(w.id, 1).en);
                    onBuy(w.id);
                  }}
                  disabled={coins < FORGE.buy[w.id]}
                  className={`${chip} bg-card hover:bg-sun-soft`}
                >
                  <Coins className="size-3.5" aria-hidden /> {have ? "Mua thêm" : "Mua"} <span lang="en">{weaponName(w.id, 1).en}</span> · {FORGE.buy[w.id]} xu
                </button>
                {([1, 2] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      speak(weaponName(w.id, (t + 1) as Tier).en);
                      onMerge(w.id, t);
                    }}
                    disabled={!canMerge(kit, w.id, t) || coins < FORGE.merge[t]}
                    aria-label={`Rèn 2 ${weaponName(w.id, t).en} thành 1 ${weaponName(w.id, (t + 1) as Tier).en}, ${FORGE.merge[t]} xu`}
                    className={`${chip} bg-sun hover:brightness-105`}
                  >
                    🔨 2×{tierStars(t)} → <span lang="en">{weaponName(w.id, (t + 1) as Tier).en}</span> · {FORGE.merge[t]} xu
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <div>
        <p className="text-sm font-bold">Bình thuốc mang vào trận (tối đa {POTION_MAX} mỗi loại)</p>
        <ul className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {Object.values(POTIONS).map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-2xl border-2 border-ink/25 bg-card p-2">
              <span aria-hidden className="text-2xl">{p.emoji}</span>
              <span className="min-w-0 flex-1 text-sm">
                <span lang="en" className="font-bold">{p.en}</span> · {p.vi}
                <span className="block text-xs text-ink-soft">
                  Có {kit.potions[p.id]} · phím {p.key} trong trận
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  speak(p.en);
                  onPotion(p.id);
                }}
                disabled={!canAddPotion(kit, p.id) || coins < p.price}
                className={`${chip} bg-card hover:bg-sun-soft`}
              >
                Mua · {p.price} xu
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
