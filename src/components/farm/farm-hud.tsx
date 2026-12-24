"use client";

import type { ReactNode } from "react";
import { BookOpen, Coins, Maximize, Minimize, Plus, ScrollText, Shirt, Sparkles, Store, Swords, Volume2, VolumeX } from "lucide-react";

/** a round button of the display: an icon, its name beside it on a wide screen, and a badge when it wants a tap */
function HudButton({ icon, label, vi, extra, badge, badgeSay = "việc cần nhận", nudge, onClick, pressed, iconOnly, wide }: { icon: ReactNode; label: string; vi?: string; extra?: string; badge?: string; badgeSay?: string; nudge?: boolean; onClick: () => void; pressed?: boolean; iconOnly?: boolean; wide?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={`${label}${vi ? ` (${vi})` : ""}${extra ? ` ${extra}` : ""}${badge ? `, ${badge} ${badgeSay}` : ""}`}
      className={`relative min-h-10 min-w-10 ${wide ? "hidden sm:flex" : "flex"} items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-card px-2.5 text-sm font-bold shadow-[0_2px_0_0_var(--color-ink)] hover:bg-sun-soft active:translate-y-px active:shadow-none ${nudge ? "farm-nudge" : ""}`}
    >
      {icon}
      {!iconOnly && (
        <span className="hidden xl:inline">
          <span lang="en">{label}</span>
          {vi && <span className="text-xs font-semibold text-ink-soft"> · {vi}</span>}
        </span>
      )}
      {extra && <span className="hidden text-xs text-ink-soft sm:inline">{extra}</span>}
      {badge && (
        <span aria-hidden className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ink bg-tangerine px-1 text-[11px] leading-4 text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

/**
 * The farm's heads-up display: level and purse on the left (with the way to earn more), and the farm's
 * menus on the right: tasks, notebook, shop, clothes and sound. Laid over the top of the map, or above the
 * grid when the farm is shown as tiles.
 */
export function FarmHud({
  level,
  title,
  into,
  need,
  coins,
  bump,
  farmToday,
  cap,
  onEarn,
  quests,
  onQuests,
  words,
  onNotebook,
  onShop,
  onLook,
  soundOn,
  onSound,
  full,
  onFull,
  hero,
  onHero,
}: {
  /** the hunter's level, and what waits on the character sheet (new pieces, points to spend) */
  hero: { lv: number; badge: number };
  onHero: () => void;
  level: number;
  /** the farmer's work title at this level */
  title: { en: string; vi: string };
  into: number;
  need: number;
  coins: number;
  /** changes whenever the purse grows, to bounce it */
  bump: number;
  farmToday: number;
  cap: number;
  onEarn: () => void;
  quests: { done: number; total: number; claimable: number };
  onQuests: () => void;
  words: string;
  onNotebook: () => void;
  onShop: () => void;
  onLook: () => void;
  soundOn: boolean;
  onSound: () => void;
  /** playing on the whole screen */
  full: boolean;
  /** only on the map */
  onFull?: () => void;
}) {
  const pct = need ? Math.round((into / need) * 100) : 100;
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="pointer-events-auto flex shrink-0 flex-col gap-1.5 sm:flex-row sm:items-center">
        <div className="flex min-h-10 items-center gap-2 rounded-full border-2 border-ink bg-card py-1 pl-1.5 pr-3 shadow-[0_2px_0_0_var(--color-ink)]" title={`${title.en} · ${title.vi} · ${need ? `${into}/${need} XP tới cấp sau` : "Cấp cao nhất"}`}>
          <span className="grid size-7 place-items-center rounded-full border-2 border-ink bg-grape font-display text-sm font-extrabold text-white">{level}</span>
          <span className="flex flex-col">
            <span className="flex items-center gap-1 text-xs font-bold leading-none">
              <Sparkles className="size-3 text-grape" aria-hidden /> <span lang="en">Level {level}</span>
              {/* the title too where there is room, read out everywhere */}
              <span lang="en" className="sr-only lg:not-sr-only lg:whitespace-nowrap lg:font-semibold lg:text-ink-soft">· {title.en}</span>
            </span>
            <span className="mt-1 block h-2 w-16 overflow-hidden rounded-full border border-ink bg-card sm:w-20" role="progressbar" aria-label="Kinh nghiệm nông trại" aria-valuenow={into} aria-valuemin={0} aria-valuemax={need || into}>
              <span className="block h-full bg-grape transition-[width] duration-500" style={{ width: `${pct}%` }} />
            </span>
          </span>
        </div>
        {/* the purse, and the character sheet beside it (on a phone the two share a row under the level) */}
        <div className="flex items-center gap-1.5">
        <div className="flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink bg-card py-1 pl-2 pr-1 shadow-[0_2px_0_0_var(--color-ink)]" title={`Hôm nay từ nông trại: ${farmToday}/${cap} xu`}>
          <Coins className="size-5 text-tangerine-deep" aria-hidden />
          <span key={bump} className={`font-display text-lg font-extrabold tabular-nums ${bump ? "stress-pop" : ""}`}>
            {coins.toLocaleString("vi-VN")}
          </span>
          <span className="sr-only">xu</span>
          <button type="button" onClick={onEarn} aria-label="Kiếm xu nhanh" title="Kiếm xu nhanh" className="ml-0.5 grid size-7 place-items-center rounded-full border-2 border-ink bg-sun hover:bg-sun-soft">
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <HudButton
          icon={
            <span aria-hidden className="relative grid size-6 place-items-center">
              <Swords className="size-5" />
              <span className="absolute -bottom-1.5 -right-2 rounded-full border border-ink bg-[#6343e0] px-1 text-[9px] font-extrabold leading-3 text-white">{hero.lv}</span>
            </span>
          }
          label="Hero"
          vi="Nhân vật"
          badge={hero.badge ? String(hero.badge) : undefined}
          badgeSay="điều mới"
          nudge={hero.badge > 0}
          onClick={onHero}
        />
        </div>
      </div>
      <div className="pointer-events-auto grid min-w-0 grid-cols-2 justify-items-end gap-1.5 sm:flex sm:flex-wrap sm:justify-end">
        <HudButton
          icon={<ScrollText className="size-5" aria-hidden />}
          label="Quests"
          vi="Nhiệm vụ"
          extra={`${quests.done}/${quests.total}`}
          badge={quests.claimable ? String(quests.claimable) : undefined}
          nudge={quests.claimable > 0}
          onClick={onQuests}
        />
        <HudButton icon={<BookOpen className="size-5" aria-hidden />} label="Words" vi="Sổ tay" extra={words} onClick={onNotebook} />
        <HudButton icon={<Store className="size-5" aria-hidden />} label="Shop" vi="Cửa hàng" onClick={onShop} />
        {/* on a phone the clothes are changed at the farmhouse, to keep the display to two rows */}
        <HudButton icon={<Shirt className="size-5" aria-hidden />} label="Outfit" vi="Thay đồ" onClick={onLook} wide />
        {/* two small buttons share one place, so a phone's display stays two rows */}
        <div className="flex gap-1.5">
          <HudButton
            icon={soundOn ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
            label={soundOn ? "Tắt âm thanh" : "Bật âm thanh"}
            pressed={soundOn}
            iconOnly
            onClick={onSound}
          />
          {onFull && (
            <HudButton
              icon={full ? <Minimize className="size-5" aria-hidden /> : <Maximize className="size-5" aria-hidden />}
              label={full ? "Thoát toàn màn hình" : "Chơi toàn màn hình"}
              pressed={full}
              iconOnly
              onClick={onFull}
            />
          )}
        </div>
      </div>
    </div>
  );
}
