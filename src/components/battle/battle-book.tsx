"use client";

/**
 * The Monster Book at the wood's edge: a page for each stage, a card for each of its monsters. A monster not yet met
 * is a dark shape; one met shows its picture, its English name and how many the farmer has beaten. A card opened
 * reads its English line aloud, with the Vietnamese under it. Beaten often enough, a monster earns up to three
 * stars: each pays coins once (taken here) and makes the farmer's blows a little harder against that kind.
 */
import { useState } from "react";
import { MONSTERS, STAGES, stageById, type MonsterId, type StageId } from "@/content/battle";
import { LORE, MASTERY } from "@/content/bestiary";
import { bookCount, nextStar, pageDone, pageKey, pageOf, stageOfMonster, starsOf, unpaid, type Book } from "@/lib/bestiary";
import { speak } from "@/lib/speech";
import { BATTLE_SHEETS } from "./battle-sheets";
import { STAGE_SHEETS } from "./stage-sheets";

type Rect = readonly [number, number, number, number, number, number];

/** where a monster's first frame is: its sheet and its rectangle there */
function picOf(kind: MonsterId): { file: string; r: Rect } {
  const wood = BATTLE_SHEETS.monsters as Record<string, readonly Rect[]>;
  const bosses = BATTLE_SHEETS.bosses as Record<string, readonly Rect[]>;
  if (wood[kind]) return { file: "monsters.png", r: wood[kind][0] };
  if (bosses[kind]) return { file: "bosses.png", r: bosses[kind][0] };
  const st = stageOfMonster(kind) as keyof typeof STAGE_SHEETS;
  const mobs = STAGE_SHEETS[st].mobs as Record<string, readonly Rect[]>;
  return { file: `stage-${st}.png`, r: mobs[kind][0] };
}

/** a monster's picture fitted in a square, or its dark shape when not yet met */
export function MonsterPic({ kind, size, hidden = false }: { kind: MonsterId; size: number; hidden?: boolean }) {
  const { file, r } = picOf(kind);
  const scale = Math.min(size / r[2], size / r[3], 2.4);
  return (
    <span aria-hidden className="relative block shrink-0 overflow-hidden" style={{ width: size, height: size }}>
      <span
        className="absolute left-1/2 top-1/2 block"
        style={{
          width: r[2],
          height: r[3],
          backgroundImage: `url(/battle/${file})`,
          backgroundPosition: `-${r[0]}px -${r[1]}px`,
          backgroundRepeat: "no-repeat",
          transform: `translate(-50%, -50%) scale(${scale})`,
          imageRendering: "pixelated",
          filter: hidden ? "brightness(0)" : undefined,
          opacity: hidden ? 0.32 : 1,
        }}
      />
    </span>
  );
}

const Stars = ({ n, className = "" }: { n: number; className?: string }) => (
  <span aria-label={`${n}/3 sao`} className={`tracking-tight ${className}`}>
    <span className="text-[#e0a400]">{"★".repeat(n)}</span>
    <span className="text-ink/25">{"★".repeat(3 - n)}</span>
  </span>
);

/** the coins waiting in the book: each star reached and each page finished, not yet taken */
export function bookRewards(book: Book, taken: readonly string[]) {
  const stars = unpaid(book, taken).map((u) => ({ key: u.key, coins: u.coins, en: `${MONSTERS[u.kind].en} ★${u.star}` }));
  const pages = STAGES.filter((s) => pageDone(book, s.id) && !taken.includes(pageKey(s.id))).map((s) => ({ key: pageKey(s.id), coins: MASTERY.page, en: `${s.en} page` }));
  return [...stars, ...pages];
}

export function BookPanel({ book, taken, opened, onTake }: { book: Book; taken: readonly string[]; opened: (id: StageId) => boolean; onTake: () => void }) {
  const [page, setPage] = useState<StageId>("wood");
  const kinds = pageOf(page);
  const [pick, setPick] = useState<MonsterId>(kinds[0]);
  const shown = kinds.includes(pick) ? pick : kinds[0];
  const rewards = bookRewards(book, taken);
  const waiting = rewards.reduce((s, r) => s + r.coins, 0);
  const count = bookCount(book);
  const met = (k: MonsterId) => (book[k] ?? 0) > 0;
  const n = book[shown] ?? 0;
  const stars = starsOf(shown, n);
  const next = nextStar(shown, n);
  const def = MONSTERS[shown];
  const done = pageDone(book, page);

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          📖 <span lang="en" className="font-bold">Monster Book</span> <span className="text-ink-soft">· Sổ quái vật</span>
          <span lang="en" className="block text-xs font-semibold text-ink-soft">
            Met {count.met}/{count.of} · each ★ = coins + {Math.round(MASTERY.dmg * 100)}% damage
          </span>
        </p>
        <button type="button" onClick={onTake} disabled={!waiting} className="btn btn-primary min-h-10 px-3 py-1 text-sm disabled:opacity-50">
          🪙 <span lang="en">{waiting ? `Collect +${waiting}` : "Nothing to collect"}</span>
        </button>
      </div>

      {/* the stages' pages */}
      <div role="tablist" aria-label="Trang của từng màn" className="flex gap-1 overflow-x-auto pb-0.5">
        {STAGES.map((s) => {
          const open = opened(s.id);
          const ks = pageOf(s.id);
          const got = ks.filter(met).length;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={page === s.id}
              aria-label={`${s.en} (${s.vi}): ${got}/${ks.length}`}
              onClick={() => {
                setPage(s.id);
                setPick(pageOf(s.id)[0]);
              }}
              className="relative flex min-h-10 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-ink/25 bg-card px-1.5 text-xs font-extrabold leading-none aria-selected:border-ink aria-selected:bg-sun-soft"
            >
              <span aria-hidden className="text-base leading-none">{open ? s.emoji : "🔒"}</span>
              <span aria-hidden className="mt-0.5 text-[10px] text-ink-soft">{got}/{ks.length}</span>
              {pageDone(book, s.id) && <span aria-hidden className="absolute -right-1 -top-1 text-[11px]">✅</span>}
            </button>
          );
        })}
      </div>

      {/* the monster opened: a fixed height so the page does not jump from one to the next */}
      <div data-book-card className="flex h-[176px] flex-col sm:h-[152px] rounded-2xl border-2 border-ink bg-[#fff8e6] p-2">
        <div className="flex items-center gap-2">
          <span className="grid size-[58px] shrink-0 place-items-center rounded-xl bg-[#e9dcc0] shadow-[inset_0_-6px_0_rgba(0,0,0,0.08)]">
            <MonsterPic kind={shown} size={52} hidden={!met(shown)} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            {met(shown) ? (
              <>
                <span className="flex items-center gap-1.5">
                  <span lang="en" className="truncate font-display text-lg font-bold capitalize leading-tight">{def.en}</span>
                  {def.boss && <span lang="en" className="shrink-0 rounded-full bg-[#7c2d12] px-1.5 text-[10px] font-extrabold uppercase text-white">Boss</span>}
                  <button
                    type="button"
                    onClick={() => speak(`${def.en}. ${LORE[shown].en}`)}
                    aria-label={`Nghe: ${def.en}`}
                    className="ml-auto grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-card text-sm"
                  >
                    🔊
                  </button>
                </span>
                <span className="truncate text-xs text-ink-soft">{def.vi}</span>
                <span lang="en" className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Stars n={stars} className="text-sm" />
                  <span className="truncate text-ink-soft">
                    {n} beaten{next ? ` · next ★ at ${next.at}` : " · mastered!"}
                    {stars > 0 && ` · +${Math.round(stars * MASTERY.dmg * 100)}% dmg`}
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="font-display text-lg font-bold leading-tight">???</span>
                <span className="text-xs text-ink-soft">
                  Chưa gặp · sống ở {stageById(page).emoji} {stageById(page).vi}
                  {def.boss ? " (trùm)" : ""}
                </span>
              </>
            )}
          </span>
        </div>
        {met(shown) ? (
          <>
            <p lang="en" className="mt-1.5 line-clamp-3 text-[13px] font-semibold leading-snug">{LORE[shown].en}</p>
            <p className="line-clamp-2 text-[11px] leading-snug text-ink-soft">{LORE[shown].vi}</p>
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">{opened(page) ? `Vào ${stageById(page).vi} để gặp nó, rồi trang này sẽ hiện câu tiếng Anh về nó.` : `Thắng màn trước để mở ${stageById(page).vi}.`}</p>
        )}
      </div>

      {/* the page's monsters */}
      <div role="radiogroup" aria-label={`Quái vật ở ${stageById(page).vi}`} className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {kinds.map((k) => {
          const m = met(k);
          const s = starsOf(k, book[k] ?? 0);
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={shown === k}
              aria-label={m ? `${MONSTERS[k].en} (${MONSTERS[k].vi}), ${s}/3 sao` : "Chưa gặp"}
              onClick={() => {
                setPick(k);
                if (m) speak(MONSTERS[k].en);
              }}
              className={`flex flex-col items-center rounded-xl border-2 px-0.5 pb-1 pt-1.5 aria-checked:border-ink aria-checked:bg-sun-soft ${MONSTERS[k].boss ? "border-[#c2410c]/50 bg-[#fff1e6]" : "border-ink/20 bg-card"}`}
            >
              <MonsterPic kind={k} size={40} hidden={!m} />
              <span lang="en" className="mt-0.5 w-full truncate text-center text-[11px] font-bold leading-tight">{m ? MONSTERS[k].en : "???"}</span>
              <Stars n={s} className="text-[11px] leading-none" />
            </button>
          );
        })}
      </div>
      <p className="text-xs text-ink-soft">
        {done ? "✅ " : "🎯 "}
        <span lang="en">Page bonus</span>: mỗi quái của trang này có ít nhất 1 ★ → +{MASTERY.page} xu.
      </p>
    </div>
  );
}
