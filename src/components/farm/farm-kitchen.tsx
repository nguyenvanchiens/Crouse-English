"use client";

/**
 * The farmhouse kitchen: the stove with its pots (one cooking, done, empty or for sale), the cook's helper asking
 * the cooking verb left out of a step of what is on (a right one: done sooner), and the recipe book, each recipe
 * three short steps in English to read and hear, with what it needs from the barn and a button to cook it.
 */
import { useState } from "react";
import { ITEMS } from "@/content/farm";
import { RECIPES, recipeById, type Recipe } from "@/content/kitchen";
import { gapLine, lacking, potPrice, potReady, type Pot } from "@/lib/farm-kitchen";
import type { FarmState } from "@/lib/farm";
import { speak } from "@/lib/speech";

const word = (r: Recipe) => ITEMS[r.dish].dish!;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function KitchenPanel({
  farm,
  now,
  level,
  coins,
  onCook,
  onAnswer,
  onTake,
  onBuyPot,
  onOutfit,
}: {
  farm: FarmState;
  now: number;
  level: number;
  coins: number;
  onCook: (id: string) => void;
  onAnswer: (pot: number, word: string) => void;
  onTake: (pot: number) => void;
  onBuyPot: () => void;
  onOutfit: () => void;
}) {
  const pots = farm.kitchen.pots;
  const open = RECIPES.filter((r) => r.unlock <= level);
  // the recipe open in the book: the learner's pick, or the dearest one the barn can make, or the first
  const [pick, setPick] = useState<string | null>(null);
  const shown = recipeById(pick ?? "") ?? [...open].reverse().find((r) => lacking(farm, r).length === 0) ?? RECIPES[0];
  const free = pots.some((p) => !p);
  const price = potPrice(farm);
  // the helper asks about the first pot still cooking whose word is not yet asked
  const asking = pots.findIndex((p) => !!p && !p.word && now < p.ready);
  const [said, setSaid] = useState<{ pot: number; recipe: string; word: string } | null>(null);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        {/* the kitchen, drawn: the stove's pots over its foot */}
        <div className="relative h-32 overflow-hidden rounded-2xl border-2 border-ink sm:h-40 short:h-24">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/farm/kitchen.webp" alt="" className="absolute inset-0 size-full object-cover object-[42%_55%]" />
          <span className="absolute left-2 top-2 rounded-lg bg-ink/70 px-2 py-0.5 text-xs font-bold text-white">
            <span lang="en">Farm Kitchen</span> · Bếp nông trại
          </span>
          <button type="button" onClick={onOutfit} className="absolute bottom-2 right-2 min-h-9 rounded-lg border-2 border-ink bg-card px-2 text-xs font-bold">
            👕 <span lang="en">Outfit</span> · Thay đồ
          </button>
        </div>

        <section aria-labelledby="stove-h">
          <h3 id="stove-h" className="mb-1.5 font-display text-lg font-bold">
            <span lang="en">Stove</span> <span className="text-sm font-semibold text-ink-soft">· Bếp lò ({pots.filter(Boolean).length}/{pots.length} nồi đang nấu)</span>
          </h3>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3">
            {pots.map((p, i) => (
              <li key={i}>
                <PotCard pot={p} i={i} now={now} onTake={onTake} />
              </li>
            ))}
            {price !== null && (
              <li>
                <button
                  type="button"
                  onClick={onBuyPot}
                  className="flex h-[124px] w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink/40 bg-white/60 px-1 text-center text-sm font-semibold hover:border-ink"
                >
                  <span aria-hidden className="text-2xl">➕</span>
                  <span lang="en" className="leading-tight">+1 pot</span>
                  <span className="text-xs leading-tight text-ink-soft">Thêm nồi</span>
                  <span className={`text-xs font-bold tabular-nums ${coins < price ? "text-[#a3352f]" : ""}`}>🪙 {price}</span>
                </button>
              </li>
            )}
          </ul>
        </section>

        {/* the cook's helper: a verb for a step of what is on */}
        <section aria-labelledby="helper-h" className="h-[168px] overflow-hidden rounded-xl border-2 border-[#e0a400] bg-[#fff6d6] p-3">
          <h3 id="helper-h" className="flex items-center gap-2 text-sm font-bold">
            <span className="min-w-0 flex-1 truncate">
              🧑‍🍳 <span lang="en">Help the cook</span> <span className="font-semibold text-ink-soft">· Phụ bếp: đúng thì nhanh x2</span>
            </span>
            {said && asking >= 0 && (
              <button type="button" onClick={() => setSaid(null)} className="min-h-8 shrink-0 rounded-lg border-2 border-ink bg-card px-2 text-xs font-bold">
                <span lang="en">Next</span> · Tiếp ›
              </button>
            )}
          </h3>
          {said ? (
            <Said said={said} />
          ) : asking >= 0 ? (
            <Ask
              key={asking}
              recipe={recipeById(pots[asking]!.recipe)!}
              onPick={(w) => {
                const r = recipeById(pots[asking]!.recipe)!;
                setSaid({ pot: asking, recipe: r.id, word: w });
                onAnswer(asking, w);
              }}
            />
          ) : (
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              {pots.some(Boolean)
                ? "Món đang nấu đã được phụ bếp rồi. Nấu thêm món mới để được hỏi tiếp nhé!"
                : "Bắt đầu nấu một món: khi nồi đang sôi, chọn đúng động từ nấu ăn còn thiếu để món chín nhanh gấp đôi."}
            </p>
          )}
        </section>

        {/* the dishes kept: the barn's shelves hold only the farm's goods */}
        <p className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border-2 border-ink/15 bg-white/70 px-3 py-1.5 text-sm">
          <span className="font-semibold">
            <span lang="en">In the barn</span> <span className="text-ink-soft">· Trong kho:</span>
          </span>
          {RECIPES.some((r) => (farm.barn[r.dish] ?? 0) > 0) ? (
            RECIPES.filter((r) => (farm.barn[r.dish] ?? 0) > 0).map((r) => (
              <span key={r.id} title={ITEMS[r.dish].en} className="rounded-lg bg-sun-soft px-1.5 font-semibold tabular-nums">
                <span aria-hidden>{ITEMS[r.dish].emoji}</span>
                <span className="sr-only">{ITEMS[r.dish].en}</span> ×{farm.barn[r.dish]}
              </span>
            ))
          ) : (
            <span className="text-ink-soft">chưa có món nào. Món nấu xong để bán hoặc giao đơn.</span>
          )}
        </p>
      </div>

      <div className="space-y-3">
        {/* the recipe open in the book */}
        <RecipeCard
          recipe={shown}
          farm={farm}
          level={level}
          free={free}
          onCook={(id) => {
            setSaid(null);
            onCook(id);
          }}
        />

        {/* every recipe, those the level has not opened locked */}
        <section aria-labelledby="book-h">
          <h3 id="book-h" className="mb-1.5 font-display text-lg font-bold">
            <span lang="en">Recipe book</span> <span className="text-sm font-semibold text-ink-soft">· Sách công thức</span>
          </h3>
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-3">
            {RECIPES.map((r) => {
              const locked = r.unlock > level;
              const can = !locked && lacking(farm, r).length === 0;
              const on = r.id === shown.id;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setPick(r.id);
                      if (!locked) speak(word(r).en);
                    }}
                    className={`relative flex h-[84px] w-full flex-col items-center justify-center rounded-xl border-2 px-1 text-center leading-tight ${
                      on ? "border-ink bg-sun-soft" : locked ? "border-ink/15 bg-ink/5" : "border-ink/25 bg-white hover:border-ink"
                    }`}
                  >
                    <span aria-hidden className={`text-2xl ${locked ? "opacity-40 grayscale" : ""}`}>{ITEMS[r.dish].emoji}</span>
                    <span lang="en" className="line-clamp-2 text-xs font-bold leading-tight">{cap(word(r).en)}</span>
                    <span className="text-[11px] text-ink-soft">{locked ? `🔒 Lv ${r.unlock}` : `🪙 ${ITEMS[r.dish].value}`}</span>
                    {can && <span aria-label="đủ nguyên liệu" className="absolute right-1 top-1 size-2.5 rounded-full bg-[#2f9e44]" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

function PotCard({ pot, i, now, onTake }: { pot: Pot | null; i: number; now: number; onTake: (i: number) => void }) {
  if (!pot)
    return (
      <div className="flex h-[124px] flex-col items-center justify-center rounded-xl border-2 border-ink/20 bg-white/70 text-center text-sm">
        <span aria-hidden className="text-2xl opacity-40">🍲</span>
        <span lang="en" className="font-semibold">Empty pot</span>
        <span className="text-xs text-ink-soft">Nồi {i + 1} trống</span>
      </div>
    );
  const r = recipeById(pot.recipe)!;
  const dish = ITEMS[r.dish];
  if (potReady(pot, now))
    return (
      <button
        type="button"
        onClick={() => onTake(i)}
        className="flex h-[124px] w-full animate-[pulse_1.6s_ease-in-out_infinite] flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#2f7a3a] bg-[#e3f6e6] text-center text-sm shadow-[0_3px_0_0_#2f7a3a]"
      >
        <span aria-hidden className="text-3xl">{dish.emoji}</span>
        <span lang="en" className="font-bold">{cap(word(r).en)} ready!</span>
        <span className="rounded-lg bg-[#2f7a3a] px-2 py-0.5 text-xs font-bold text-white">
          <span lang="en">Take</span> · Lấy món
        </span>
      </button>
    );
  const done = Math.min(1, Math.max(0, (now - pot.start) / Math.max(1, pot.ready - pot.start)));
  return (
    <div className="flex h-[124px] flex-col items-center justify-center gap-1 rounded-xl border-2 border-ink/40 bg-white px-2 text-center text-sm">
      <span aria-hidden className="text-3xl motion-safe:animate-[bounce_2s_ease-in-out_infinite]">{dish.emoji}</span>
      <span lang="en" className="line-clamp-1 font-bold">{cap(word(r).en)}</span>
      <span
        role="progressbar"
        aria-label={`${word(r).en}: đang nấu`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(done * 100)}
        className="h-2 w-full overflow-hidden rounded-full bg-ink/10"
      >
        <span className="block h-full rounded-full bg-[#ff8a1c]" style={{ width: `${done * 100}%` }} />
      </span>
      <span className="text-xs font-semibold tabular-nums text-ink-soft">
        ⏳ {clock(pot.ready - now)}
        {pot.word === "right" && <span className="text-[#2f7a3a]"> · ⚡ x2</span>}
      </span>
    </div>
  );
}

/** the cooking verb left out of a step: its two wrong words and the right one, in a fixed order (by the alphabet) */
function Ask({ recipe, onPick }: { recipe: Recipe; onPick: (w: string) => void }) {
  const options = [recipe.gap.word, ...recipe.gap.wrong].sort();
  const line = gapLine(recipe);
  return (
    <div className="mt-1.5">
      <p className="flex items-center gap-2 text-[15px]">
        <span aria-hidden className="text-xl">{ITEMS[recipe.dish].emoji}</span>
        <span lang="en" className="line-clamp-2 min-w-0 flex-1 font-semibold leading-snug">{line}</span>
      </p>
      <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">{recipe.steps[recipe.gap.step].vi}</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {options.map((w) => (
          <button key={w} type="button" onClick={() => onPick(w)} className="min-h-10 rounded-xl border-2 border-ink/25 bg-white px-1 text-sm font-bold hover:border-ink">
            <span lang="en">{w}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** what the helper's last word got */
function Said({ said }: { said: { recipe: string; word: string } }) {
  const r = recipeById(said.recipe)!;
  const right = said.word === r.gap.word;
  const step = r.steps[r.gap.step];
  return (
    <div className="mt-1.5" role="status">
      <p className={`text-sm font-bold ${right ? "text-[#2f7a3a]" : "text-[#a3352f]"}`}>
        {right ? (
          <>
            ✓ <span lang="en">Right!</span> Món {word(r).vi} chín nhanh gấp đôi ⚡
          </>
        ) : (
          <>
            ✗ Chưa đúng: phải là <span lang="en">“{r.gap.word}”</span>. Món vẫn chín như thường.
          </>
        )}
      </p>
      <p className="mt-1 flex items-center gap-2 text-[15px]">
        <span lang="en" className="line-clamp-2 min-w-0 flex-1 leading-snug">{step.en}</span>
        <button type="button" onClick={() => speak(step.en)} aria-label={`Nghe: ${step.en}`} className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-card">
          🔊
        </button>
      </p>
      <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">{step.vi}</p>
    </div>
  );
}

function RecipeCard({ recipe: r, farm, level, free, onCook }: { recipe: Recipe; farm: FarmState; level: number; free: boolean; onCook: (id: string) => void }) {
  const dish = ITEMS[r.dish];
  const locked = r.unlock > level;
  const short = lacking(farm, r);
  const can = !locked && free && short.length === 0;
  const all = r.steps.map((s) => s.en).join(" ");
  return (
    <article aria-labelledby="recipe-h" className="rounded-xl border-2 border-ink/70 bg-[#fffaf0] p-3 shadow-[0_3px_0_0_rgba(31,27,46,0.25)]">
      <div className="flex items-start gap-2">
        <span aria-hidden className="text-4xl leading-none">{dish.emoji}</span>
        <div className="min-w-0 flex-1">
          <h3 id="recipe-h" className="truncate font-display text-lg font-bold leading-tight">
            <span lang="en">{cap(dish.en)}</span>
          </h3>
          <p className="truncate text-xs text-ink-soft">{dish.vi}</p>
          <p className="truncate text-xs font-semibold tabular-nums">
            ⏱ {r.minutes} phút · 🪙 {dish.value} xu · +{r.xp} XP
          </p>
        </div>
        <button type="button" onClick={() => speak(all)} aria-label="Nghe công thức" className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-card">
          🔊
        </button>
      </div>
      <ol className="mt-2 h-[184px] space-y-1.5 overflow-hidden text-sm">
        {r.steps.map((s, k) => (
          <li key={k} className="flex gap-2">
            <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">{k + 1}</span>
            <span className="min-w-0">
              <span lang="en" className="line-clamp-2 font-semibold leading-5">{s.en}</span>
              <span className="line-clamp-1 text-xs text-ink-soft">{s.vi}</span>
            </span>
          </li>
        ))}
      </ol>
      <ul aria-label="Nguyên liệu" className="mt-1 flex h-8 flex-wrap gap-1.5 overflow-hidden">
        {Object.entries(r.needs).map(([item, n]) => {
          const have = farm.barn[item] ?? 0;
          return (
            <li
              key={item}
              title={ITEMS[item].en}
              className={`rounded-lg border-2 px-1.5 py-0.5 text-sm font-semibold tabular-nums ${have >= n ? "border-[#2f7a3a]/50 bg-[#e3f6e6]" : "border-[#a3352f]/40 bg-[#fdeceb]"}`}
            >
              <span aria-hidden>{ITEMS[item].emoji}</span> <span className="sr-only">{ITEMS[item].en}: </span>
              {Math.min(have, 99)}/{n}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={!can}
        onClick={() => onCook(r.id)}
        className="btn btn-primary mt-2 h-11 w-full truncate whitespace-nowrap text-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        {locked ? (
          <>🔒 Mở ở cấp {r.unlock}</>
        ) : !free ? (
          <><span lang="en">All pots busy</span> · Hết nồi trống</>
        ) : short.length ? (
          <>Thiếu {short.map((x) => `${x.need - x.have} ${ITEMS[x.item].emoji}`).join(", ")}</>
        ) : (
          <>
            🍳 <span lang="en">Cook</span> · Nấu ({r.minutes} phút)
          </>
        )}
      </button>
    </article>
  );
}
