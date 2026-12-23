"use client";

/**
 * The anvil at the smithy: a weapon laid on it and struck up a level, +1 to +10. The scene first (the forge's fire,
 * the anvil, the weapon on it, the hammer coming down three times in a shower of sparks, then the weapon flaring gold
 * or the strike glancing off), then the weapon to strike, its chance and what it takes, the charms to use, the
 * materials to buy, and spare weapons to break into stones. The sums are lib/forge-plus's; the caller pays.
 */
import { useEffect, useRef, useState } from "react";
import { TIERS, WEAPONS, tierStars, weaponName, type Tier, type WeaponId } from "@/content/battle";
import { MATS, PLUS_MAX, SALVAGE, plusGlow, type MatId } from "@/content/forge";
import { countOf, type Kit } from "@/lib/battle-gear";
import { blessedFits, canSalvage, chanceOf, costOf, plusOf, plusMul, strikeBlock, type Strike, type StrikeBlock, type StrikeWith } from "@/lib/forge-plus";
import { play } from "@/lib/farm-sfx";
import { WeaponIcon } from "../battle/battle-forge";
import { MatIcon, PlusWeaponIcon, plusLabel, plusText } from "./forge-icons";
import { FORGE_T, ForgeScene } from "./forge-scene";

const FAIL_TEXT = {
  keep: "Trượt: giữ nguyên cấp",
  down: "Trượt: tụt 1 cấp",
  crack: "Trượt: tụt 2 cấp",
} as const;
const BLOCK_TEXT: Record<StrikeBlock, string> = {
  none: "Chưa có vũ khí này",
  max: "Đã tối đa +10",
  stones: "Thiếu đá cường hoá",
  charm: "Hết bùa may mắn",
  ward: "Hết bùa bảo hộ",
  blessed: "Hết đá thần",
  blessedTop: "Đá thần chỉ dùng tới +7",
  coins: "Không đủ xu",
};

export function AnvilPanel({
  kit,
  coins,
  onStrike,
  onBuyMat,
  onSalvage,
}: {
  kit: Kit;
  coins: number;
  /** strikes (and pays); the outcome, or null when it could not be made */
  onStrike: (id: WeaponId, tier: Tier, w: StrikeWith) => Strike | null;
  onBuyMat: (id: MatId, n: number) => void;
  onSalvage: (id: WeaponId, tier: Tier) => void;
}) {
  const owned = WEAPONS.flatMap((w) =>
    TIERS.filter((t) => countOf(kit.gear, w.id, t) > 0).map((t) => ({
      id: w.id,
      tier: t,
    })),
  );
  const [pick, setPick] = useState<{ id: WeaponId; tier: Tier }>({
    id: kit.weapon,
    tier: kit.tier,
  });
  const cur = owned.find((o) => o.id === pick.id && o.tier === pick.tier) ?? {
    id: kit.weapon,
    tier: kit.tier,
  };
  const [use, setUse] = useState<StrikeWith>({});
  const [phase, setPhase] = useState<"idle" | "strike" | "done">("idle");
  const [last, setLast] = useState<Strike | null>(null);
  /** strikes made, so each one's animation starts afresh */
  const [count, setCount] = useState(0);
  const [log, setLog] = useState<{ key: number; text: string; ok: boolean }[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), []);

  const n = plusOf(kit, cur.id, cur.tier);
  // a blessed stone only below +7: dropped from the strike when the weapon is past it
  const w: StrikeWith = { ...use, blessed: !!use.blessed && blessedFits(n) };
  const chance = chanceOf(kit, cur.id, cur.tier, w);
  const cost = costOf(kit, cur.id, cur.tier, w);
  const block = strikeBlock(kit, cur.id, cur.tier, w, coins);
  const busy = phase === "strike";
  // while the hammer falls, the weapon shows the level it had
  const shown = busy && last ? last.from : n;

  const strike = () => {
    if (busy || block) return;
    const r = onStrike(cur.id, cur.tier, w);
    if (!r) return;
    setLast(r);
    const made = count + 1;
    setCount(made);
    setPhase("strike");
    // the three blows of the hammer, then the outcome
    for (const at of FORGE_T.blows) timers.current.push(window.setTimeout(() => play("chop"), at));
    timers.current.push(
      window.setTimeout(() => {
        setPhase("done");
        play(r.ok ? "level" : "wrong");
        const name = weaponName(cur.id, cur.tier).en;
        setLog((l) =>
          [
            {
              key: made,
              ok: r.ok,
              text: r.ok ? `${name} +${r.from} → +${r.to} ✨` : `${name} +${r.from} → +${r.to} (trượt)`,
            },
            ...l,
          ].slice(0, 3),
        );
      }, FORGE_T.reveal),
    );
    // charms run out: let go of a toggle with none left
    setUse((u) => ({
      charm: u.charm && r.kit.mats.charm > 0,
      ward: u.ward && r.kit.mats.ward > 0,
      blessed: u.blessed && r.kit.mats.blessed > 0,
    }));
  };

  const toggle = (k: keyof StrikeWith) => setUse((u) => ({ ...u, [k]: !u[k] }));

  return (
    <div className="space-y-2">
      {/* on a short screen the forge sits beside its controls, so the hammer is seen when Strike is pressed */}
      <div className="space-y-2 short:grid short:grid-cols-2 short:items-start short:gap-3 short:space-y-0">
        <div className="space-y-2">
          {/* the forge, drawn; over it the level, its ten stars, the weapon's name, and the outcome */}
          <div className="relative h-40 overflow-hidden rounded-2xl border-2 border-ink bg-[#160c10] shadow-[inset_0_0_0_2px_#5b4448]" aria-live="polite">
            <ForgeScene id={cur.id} tier={cur.tier} level={shown} outcome={last} run={count} />
            <p key={`lv${shown}`} className={`absolute left-3 top-1 text-4xl font-black tabular-nums ${phase === "done" && last?.ok ? "anvil-pop" : ""}`} style={plusText(shown)}>
              +{shown}
            </p>
            {/* the ten stars: struck ones lit in their level's colour, the next one beating */}
            <div aria-hidden className="absolute left-3.5 top-12 flex gap-[3px]">
              {Array.from({ length: PLUS_MAX }, (_, k) => {
                const lv = k + 1;
                const lit = lv <= shown;
                const c = plusGlow(lv);
                return (
                  <span
                    key={`${lv}-${lit ? count : "o"}`}
                    className={`size-2.5 rotate-45 rounded-[2px] border ${lit ? "border-[#120a0e]" : "border-white/30 bg-black/45"} ${lv === shown + 1 && !busy ? "anvil-next" : ""} ${lit && lv === shown && phase === "done" && last?.ok ? "anvil-pop" : ""}`}
                    style={lit ? { background: c ? `rgb(${c.join(",")})` : "#e4e7f0", boxShadow: c ? `0 0 5px rgb(${c.join(",")})` : undefined } : undefined}
                  />
                );
              })}
            </div>
            <p
              key={`n${phase === "done" ? count : 0}`}
              className={`absolute bottom-1.5 left-3 max-w-[60%] truncate text-xs font-bold text-[#ffd9a0] [text-shadow:0_1px_0_#000] ${phase === "done" ? "anvil-name" : ""}`}
            >
              <span lang="en">{weaponName(cur.id, cur.tier).en}</span> {cur.tier > 1 && tierStars(cur.tier)} · 🗡️ ×{plusMul(shown).toFixed(2)}
            </p>
            {/* the outcome, slammed down over the forge */}
            {phase === "done" && last && (
              <div key={`r${count}`} className={`pointer-events-none absolute inset-x-0 top-[55%] text-center ${last.ok ? "anvil-banner" : "anvil-sag"}`}>
                <p
                  lang="en"
                  className="text-3xl font-black uppercase tracking-wider"
                  style={
                    last.ok
                      ? plusText(Math.max(10, last.to))
                      : { color: "#ff6b5e", filter: "drop-shadow(0 2px 0 #120a0e) drop-shadow(0 0 1px #120a0e)" }
                  }
                >
                  {last.ok ? "Success!" : "Failed"}
                </p>
                <p className="text-xs font-bold text-white [text-shadow:0_1px_0_#000,0_0_4px_#000]">
                  {last.ok ? "Thành công" : "Trượt"} · +{last.from} → +{last.to}
                </p>
              </div>
            )}
          </div>

          {/* which weapon */}
          <div role="radiogroup" aria-label="Chọn vũ khí để đập" className="flex gap-1.5 overflow-x-auto pb-1">
            {owned.map((o) => {
              const lv = plusOf(kit, o.id, o.tier);
              const on = o.id === cur.id && o.tier === cur.tier;
              return (
                <button
                  key={`${o.id}-${o.tier}`}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={busy}
                  onClick={() => setPick(o)}
                  aria-label={`${weaponName(o.id, o.tier).en} ${"★".repeat(o.tier)} +${lv}${kit.weapon === o.id && kit.tier === o.tier ? ", đang cầm" : ""}`}
                  className="relative grid size-12 shrink-0 place-items-center rounded-xl border-2 border-ink/30 bg-card aria-checked:border-ink aria-checked:bg-sun"
                >
                  <PlusWeaponIcon id={o.id} tier={o.tier} plus={lv} size={32} />
                  {lv > 0 && (
                    <span
                      aria-hidden
                      className="absolute -right-1 -top-1 rounded-full border border-ink bg-[#1d1a24] px-1 text-[10px] font-black leading-4"
                      style={{ color: plusLabel(lv) }}
                    >
                      +{lv}
                    </span>
                  )}
                  {kit.weapon === o.id && kit.tier === o.tier && (
                    <span aria-hidden className="absolute -bottom-1 rounded-full bg-[#4fc04a] px-1 text-[9px] font-bold leading-3 text-white">
                      ✋
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          {/* the chance, and what it takes */}
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-xl border-2 border-ink/25 bg-card px-3 py-2">
            <p className="text-3xl font-black tabular-nums" aria-label={`Tỉ lệ thành công ${Math.round(chance.total * 100)}%`}>
              {n >= PLUS_MAX ? "MAX" : `${Math.round(chance.total * 100)}%`}
            </p>
            <div className="min-w-0 text-xs leading-snug">
              <p className="font-bold">
                +{n} → +{Math.min(PLUS_MAX, n + 1)} ·{" "}
                {chance.sure
                  ? "✨ chắc chắn"
                  : `gốc ${Math.round(chance.base * 100)}%${chance.charm ? ` · 🍀 +${Math.round(chance.charm * 100)}%` : ""}${chance.stack ? ` · tích may +${Math.round(chance.stack * 100)}%` : ""}`}
              </p>
              {/* the chance as a bar: the weapon's own, the charm's, the misses' */}
              {n < PLUS_MAX && (
                <div aria-hidden className="my-1 flex h-2 overflow-hidden rounded-full bg-[#e9d6cf] ring-1 ring-ink/20">
                  {chance.sure ? (
                    <span className="w-full bg-[linear-gradient(90deg,#ffd23f,#fff1a8,#ffd23f)]" />
                  ) : (
                    (
                      [
                        [chance.base, "#3aa84a"],
                        [chance.charm, "#8fd65a"],
                        [chance.stack, "#2bb3a3"],
                      ] as const
                    ).map(([v, c], k) => <span key={k} className="h-full" style={{ width: `${Math.max(0, v) * 100}%`, background: c }} />)
                  )}
                </div>
              )}
              <p className="text-ink-soft">
                {cost ? (
                  <>
                    Tốn{" "}
                    {cost.stones > 0 ? (
                      <>
                        <MatIcon id="stone" size={12} /> {cost.stones} (có {kit.mats.stone})
                      </>
                    ) : (
                      <>
                        <MatIcon id="blessed" size={12} /> 1 đá thần
                      </>
                    )}{" "}
                    · 🪙 {cost.coins} · {FAIL_TEXT[cost.fail]}
                  </>
                ) : (
                  "Vũ khí đã ở cấp cao nhất."
                )}
              </p>
            </div>
          </div>

          {/* the charms for this strike */}
          <div className="grid grid-cols-3 gap-1.5">
            {(["charm", "ward", "blessed"] as const).map((id) => {
              const off = kit.mats[id] <= 0 || (id === "blessed" && !blessedFits(n));
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={!!use[id] && !off}
                  disabled={off || busy}
                  onClick={() => toggle(id)}
                  title={MATS[id].about}
                  className="min-h-11 rounded-xl border-2 border-ink/30 bg-card px-1 text-xs font-bold leading-tight aria-pressed:border-ink aria-pressed:bg-[#c8f0b0] disabled:opacity-45"
                >
                  <MatIcon id={id} size={13} /> <span lang="en">{MATS[id].en}</span>
                  <span className="block font-semibold text-ink-soft">
                    {MATS[id].vi} ×{kit.mats[id]}
                  </span>
                </button>
              );
            })}
          </div>

          <button type="button" onClick={strike} disabled={!!block || busy} className="btn btn-primary min-h-12 w-full text-base">
            {busy ? (
              "🔨 …"
            ) : block ? (
              BLOCK_TEXT[block]
            ) : (
              <>
                🔨 <span lang="en">Strike</span> · Đập
              </>
            )}
          </button>

          {/* the last strikes */}
          <ul className="h-[3.25rem] space-y-0.5 overflow-hidden text-xs" aria-label="Lần đập gần đây">
            {log.map((l) => (
              <li key={l.key} className={l.ok ? "font-bold text-[#22691e]" : "text-[#b3261e]"}>
                {l.ok ? "✅" : "💥"} {l.text}
              </li>
            ))}
            {!log.length && <li className="text-ink-soft">Mỗi lần trượt liên tiếp: +4% cho lần sau (tối đa +40%), thành công thì về 0.</li>}
          </ul>
        </div>
      </div>

      {/* the materials, to buy */}
      <section aria-label="Mua nguyên liệu">
        <h3 className="text-sm font-bold">
          🛒 <span lang="en">Materials</span> <span className="font-semibold text-ink-soft">· nguyên liệu đập đồ · có 🪙 {coins}</span>
        </h3>
        <ul className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {(Object.keys(MATS) as MatId[]).map((id) => (
            <li key={id} className={`flex items-center gap-2 rounded-xl border-2 border-ink/25 bg-card px-2 py-1.5 ${id === "stone" ? "sm:col-span-2" : ""}`}>
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg border-2 border-ink/30 bg-[#2a1c20]">
                <MatIcon id={id} size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-tight">
                  <span lang="en">{MATS[id].en}</span> · {MATS[id].vi} <span className="text-ink-soft">×{kit.mats[id]}</span>
                </p>
                <p className="truncate text-[11px] text-ink-soft">{MATS[id].about}</p>
              </div>
              {(id === "stone" ? [1, 10] : [1]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onBuyMat(id, k)}
                  disabled={busy || coins < MATS[id].price * k}
                  aria-label={`Mua ${k} ${MATS[id].vi}, ${MATS[id].price * k} xu`}
                  className="min-h-9 shrink-0 rounded-full border-2 border-ink bg-sun px-2 text-xs font-bold disabled:opacity-40"
                >
                  {k > 1 ? `×${k} ` : ""}🪙 {MATS[id].price * k}
                </button>
              ))}
            </li>
          ))}
        </ul>
      </section>

      {/* spare weapons into stones */}
      <details className="rounded-xl border-2 border-ink/25 bg-card px-2 py-1.5">
        <summary className="min-h-9 cursor-pointer py-1 text-sm font-bold">
          ♻️ <span lang="en">Salvage</span> <span className="font-semibold text-ink-soft">· phân giải vũ khí thừa lấy đá</span>
        </summary>
        <ul className="mt-1 space-y-1">
          {owned.map((o) => {
            const count = countOf(kit.gear, o.id, o.tier);
            const ok = canSalvage(kit, o.id, o.tier);
            return (
              <li key={`${o.id}-${o.tier}`} className="flex items-center gap-2">
                <WeaponIcon id={o.id} tier={o.tier} size={24} />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                  <span lang="en">{weaponName(o.id, o.tier).en}</span> {"★".repeat(o.tier)} ×{count}
                  {plusOf(kit, o.id, o.tier) > 0 && count <= 1 ? <span className="text-[#b3261e]"> · mất +{plusOf(kit, o.id, o.tier)}</span> : null}
                </span>
                <button
                  type="button"
                  disabled={!ok || busy}
                  onClick={() => onSalvage(o.id, o.tier)}
                  aria-label={`Phân giải 1 ${weaponName(o.id, o.tier).en} ${"★".repeat(o.tier)}, được ${SALVAGE[o.tier]} đá`}
                  className="min-h-9 shrink-0 rounded-full border-2 border-ink bg-card px-2 text-xs font-bold disabled:opacity-40"
                >
                  → <MatIcon id="stone" size={12} /> {SALVAGE[o.tier]}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-1 text-[11px] text-ink-soft">Không phân giải được món đang cầm cuối cùng, hay vũ khí cuối cùng của bạn.</p>
      </details>
    </div>
  );
}
