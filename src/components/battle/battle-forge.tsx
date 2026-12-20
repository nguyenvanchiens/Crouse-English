"use client";

/**
 * The forge at the wood's edge: weapons of the first tier to buy, two of a kind forged into one of the next tier,
 * and potions to carry into the fight. Paid in the farm's coins.
 */
import { Coins } from "lucide-react";
import { Fragment, useState } from "react";
import { ARMORS, FORGE, POTIONS, POTION_MAX, RINGS, TIERS, WEAPONS, tierStars, weaponById, weaponName, type ArmorId, type PotionId, type RingId, type Tier, type WeaponId } from "@/content/battle";
import { canAddPotion, canMerge, countOf, hasWeapon, type Kit } from "@/lib/battle-gear";
import { speak } from "@/lib/speech";

/** a weapon's drawn icon at its tier (32 pixels, kept crisp at whole multiples) */
export function WeaponIcon({ id, tier = 1, size = 32, className = "" }: { id: WeaponId; tier?: Tier; size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a 32-pixel sprite, nothing to optimise
  return <img src={`/battle/weapon-${id}${tier > 1 ? `-${tier}` : ""}.png`} alt="" width={size} height={size} className={`shrink-0 [image-rendering:pixelated] ${className}`} />;
}

const chip = "inline-flex min-h-9 items-center justify-center gap-1 rounded-full border-2 border-ink px-2.5 text-xs font-bold disabled:opacity-40";

/** whether a weapon can be forged up now, at either tier */
const forgeable = (kit: Kit, coins: number, id: WeaponId) => ([1, 2] as const).some((t) => canMerge(kit, id, t) && coins >= FORGE.merge[t]);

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
  // one weapon open at a time: the first that can be forged up, else the first owned
  const [open, setOpen] = useState<WeaponId>(() => (WEAPONS.find((w) => forgeable(kit, coins, w.id)) ?? WEAPONS.find((w) => hasWeapon(kit.gear, w.id)) ?? WEAPONS[0]).id);
  const w = weaponById(open);
  const best = (id: WeaponId) => ([3, 2, 1] as Tier[]).find((t) => countOf(kit.gear, id, t) > 0) ?? 1;
  return (
    <div className="mt-2 space-y-3">
      <p className="text-sm">
        🔨 <span lang="en">Forge two of a kind into one stronger weapon.</span> <span className="text-ink-soft">(2 cái cùng bậc → 1 bậc trên)</span>
        <span className="block">
          <span lang="en">You have</span> <strong>{coins} xu</strong>
        </span>
      </p>
      <div role="group" aria-label="Chọn vũ khí" className="grid grid-cols-5 gap-1.5">
        {WEAPONS.map((x) => {
          const have = hasWeapon(kit.gear, x.id);
          const ready = forgeable(kit, coins, x.id);
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={open === x.id}
              aria-label={`${weaponName(x.id, 1).en} (${weaponName(x.id, 1).vi})${ready ? ", rèn được" : ""}`}
              onClick={() => setOpen(x.id)}
              className="relative grid min-h-14 place-items-center rounded-xl border-2 border-ink/25 bg-card aria-pressed:border-ink aria-pressed:bg-sun-soft"
            >
              <WeaponIcon id={x.id} tier={best(x.id)} className={have ? "" : "opacity-30 grayscale"} />
              {ready && <span aria-hidden className="absolute right-1 top-1 size-2.5 rounded-full border border-ink bg-[#ff6b5e]" />}
            </button>
          );
        })}
      </div>
      <section aria-label={weaponName(open, 1).vi} className="rounded-2xl border-2 border-ink/25 bg-card p-2">
        <p className="text-sm font-bold">
          <span lang="en">{weaponName(open, 1).en}</span> <span className="font-semibold text-ink-soft">· {weaponName(open, 1).vi}</span>
          <span className="block text-xs font-normal text-ink-soft" lang="en">{w.does}</span>
        </p>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-1">
          {TIERS.map((t) => {
            const n = countOf(kit.gear, open, t);
            const step = (t === 1 ? null : ((t - 1) as 1 | 2));
            return (
              <Fragment key={t}>
                {step && (
                  <button
                    type="button"
                    onClick={() => {
                      speak(weaponName(open, t).en);
                      onMerge(open, step);
                    }}
                    disabled={!canMerge(kit, open, step) || coins < FORGE.merge[step]}
                    aria-label={`Rèn 2 ${weaponName(open, step).en} thành 1 ${weaponName(open, t).en}, ${FORGE.merge[step]} xu`}
                    className="mt-3 flex min-h-11 flex-col items-center justify-center rounded-xl border-2 border-ink bg-sun px-1.5 text-[11px] font-extrabold leading-tight hover:brightness-105 disabled:border-ink/30 disabled:bg-ink/5 disabled:opacity-60"
                  >
                    <span aria-hidden>🔨</span>
                    {FORGE.merge[step]}
                    <span className="hidden sm:inline"> xu</span>
                  </button>
                )}
                <div className={`flex min-w-0 flex-col items-center rounded-xl border-2 px-1 py-1.5 text-center ${n ? "border-ink bg-sun-soft" : "border-ink/15"}`}>
                  <span className="relative">
                    <WeaponIcon id={open} tier={t} size={40} className={n ? "" : "opacity-30 grayscale"} />
                    <span className="absolute -bottom-1 -right-2 rounded-full border-2 border-ink bg-card px-1 text-[10px] font-extrabold leading-tight">×{n}</span>
                  </span>
                  <span lang="en" className="mt-1 text-[11px] font-bold leading-tight">{weaponName(open, t).en}</span>
                  <span className="text-[10px] font-extrabold leading-tight text-[#b07800]">{tierStars(t)}</span>
                </div>
              </Fragment>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            speak(weaponName(open, 1).en);
            onBuy(open);
          }}
          disabled={coins < FORGE.buy[open]}
          aria-label={`Buy ${weaponName(open, 1).en} (mua ${weaponName(open, 1).vi}), ${FORGE.buy[open]} xu`}
          className={`${chip} mt-2 w-full bg-card hover:bg-sun-soft`}
        >
          <Coins className="size-3.5" aria-hidden /> <span lang="en">{hasWeapon(kit.gear, open) ? "Buy one more" : "Buy"}</span> · {hasWeapon(kit.gear, open) ? "Mua thêm" : "Mua"} · {FORGE.buy[open]} xu
        </button>
      </section>
      <div>
        <p className="text-sm font-bold">
          <span lang="en">Potions</span> <span className="font-semibold text-ink-soft">· Bình thuốc (max {POTION_MAX})</span>
        </p>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {Object.values(POTIONS).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                speak(p.en);
                onPotion(p.id);
              }}
              disabled={!canAddPotion(kit, p.id) || coins < p.price}
              aria-label={`Mua ${p.vi}, ${p.price} xu, đang có ${kit.potions[p.id]}, phím ${p.key}`}
              className="flex min-h-12 items-center gap-2 rounded-xl border-2 border-ink/30 bg-card px-2 text-left hover:bg-sun-soft disabled:opacity-50"
            >
              <span aria-hidden className="text-xl">{p.emoji}</span>
              <span className="min-w-0 text-xs leading-tight">
                <span lang="en" className="font-bold">{p.en}</span> ×{kit.potions[p.id]}
                <span className="block text-ink-soft">
                  {p.vi} · {p.price} xu · <span lang="en">key</span> {p.key}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Armour and rings: bought once, kept, and one of each worn into the wood (tap again to take it off). Each is named
 * in English, said aloud when bought.
 */
export function GearPanel({
  kit,
  coins,
  onBuyArmor,
  onBuyRing,
  onWearArmor,
  onWearRing,
}: {
  kit: Kit;
  coins: number;
  onBuyArmor: (id: ArmorId) => void;
  onBuyRing: (id: RingId) => void;
  onWearArmor: (id: ArmorId | null) => void;
  onWearRing: (id: RingId | null) => void;
}) {
  const row = (
    item: { id: string; en: string; vi: string; emoji: string; price: number; does: string },
    pic: string,
    owned: boolean,
    worn: boolean,
    buy: () => void,
    wear: () => void,
  ) => (
    <li key={item.id} className={`flex items-center gap-2 rounded-xl border-2 px-2 py-1.5 ${worn ? "border-ink bg-sun-soft" : "border-ink/25 bg-card"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a 32-pixel sprite, nothing to optimise */}
      <img src={pic} alt="" width={32} height={32} className="size-8 shrink-0 [image-rendering:pixelated]" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold leading-tight">
          <span lang="en">{item.en}</span> <span className="font-semibold text-ink-soft">· {item.vi}</span>
        </span>
        <span lang="en" className="block text-xs leading-tight text-ink-soft">{item.does}</span>
      </span>
      {owned ? (
        <button type="button" aria-pressed={worn} onClick={wear} className={`${chip} ${worn ? "bg-sun" : "bg-card"}`}>
          {worn ? "✓ Worn" : "Wear"}
          <span className="hidden sm:inline">{worn ? " · Đang đeo" : " · Đeo"}</span>
        </button>
      ) : (
        <button type="button" disabled={coins < item.price} onClick={buy} className={`${chip} bg-sun`}>
          <Coins className="size-3.5" aria-hidden /> {item.price}
        </button>
      )}
    </li>
  );
  return (
    <div className="mt-2 space-y-3">
      <p className="text-sm">
        🛡️ <span lang="en">Armor and a ring for the fight.</span> <span className="text-ink-soft">(mua một lần, giữ mãi)</span>
        <span className="block">
          <span lang="en">You have</span> <strong>{coins} xu</strong>
        </span>
      </p>
      <section aria-label="Giáp">
        <p className="text-sm font-bold"><span lang="en">Armor</span> <span className="font-semibold text-ink-soft">· Giáp</span></p>
        <ul className="mt-1 grid gap-1.5">
          {ARMORS.map((a) =>
            row(a, `/battle/armor-${a.id}.png`, kit.armors.includes(a.id), kit.armor === a.id, () => onBuyArmor(a.id), () => onWearArmor(kit.armor === a.id ? null : a.id)),
          )}
        </ul>
      </section>
      <section aria-label="Nhẫn">
        <p className="text-sm font-bold"><span lang="en">Rings</span> <span className="font-semibold text-ink-soft">· Nhẫn</span></p>
        <ul className="mt-1 grid gap-1.5">
          {RINGS.map((r) => row(r, `/battle/ring-${r.id}.png`, kit.rings.includes(r.id), kit.ring === r.id, () => onBuyRing(r.id), () => onWearRing(kit.ring === r.id ? null : r.id)))}
        </ul>
      </section>
    </div>
  );
}
