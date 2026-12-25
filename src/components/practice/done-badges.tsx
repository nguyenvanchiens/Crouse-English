import { BookOpenCheck, CalendarCheck, Flame, Languages, Star, Target, Trophy, type LucideIcon } from "lucide-react";
import { badges, nextLine, type Badge, type BadgeIcon } from "@/lib/badges";
import type { ProgressState } from "@/lib/progress-core";

const ICON: Record<BadgeIcon, LucideIcon> = { lesson: BookOpenCheck, flame: Flame, words: Languages, target: Target, trophy: Trophy, star: Star, calendar: CalendarCheck };

/** The badge of the learner's shelf, on a ribbon. */
function Medal({ badge, small }: { badge: Badge; small: boolean }) {
  const Icon = ICON[badge.icon];
  const tail = `absolute top-1/2 border-[2.5px] border-ink bg-tangerine ${small ? "h-12 w-5" : "h-24 w-10 short:h-14 short:w-6"}`;
  return (
    <span aria-hidden className={`practice-pop relative shrink-0 ${small ? "size-16" : "mx-auto block size-36 short:size-20"}`}>
      <span className={`${tail} left-[16%] rotate-[18deg]`} />
      <span className={`${tail} right-[16%] -rotate-[18deg]`} />
      <span className="absolute inset-0 grid place-items-center rounded-full border-[3px] border-ink bg-sun shadow-[0_5px_0_0_var(--color-ink)]">
        <Icon className={small ? "size-8" : "size-18 short:size-10"} strokeWidth={2.2} />
      </span>
    </span>
  );
}

/** The one to go for after it; nothing at the end of its ladder. */
function Next({ badge, all, className }: { badge: Badge; all: Badge[]; className: string }) {
  const line = nextLine(badge, all);
  return line && (
    <p className={className}>
      Tiếp theo: <strong className="inline-block font-bold">{line}</strong>
    </p>
  );
}

/** What this session won, how, and what is next on the same ladder; one badge large, several in a list. */
export function BadgeStep({ won, state }: { won: Badge[]; state: ProgressState }) {
  const all = badges(state);
  if (won.length === 1) {
    const [badge] = won;
    return (
      <div className="mx-auto w-full max-w-md text-center">
        <Medal badge={badge} small={false} />
        <h1 className="mt-12 text-balance font-display text-3xl font-extrabold leading-tight min-[360px]:text-4xl short:mt-6 short:text-3xl">
          <span className="block text-xl">Huy hiệu mới: </span>
          {badge.name}
        </h1>
        <p className="mt-1.5 text-lg">{badge.how}</p>
        <Next badge={badge} all={all} className="mx-auto mt-6 w-fit rounded-2xl border-2 border-ink bg-card px-4 py-2.5 short:mt-3" />
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-center font-display text-3xl font-extrabold leading-tight min-[360px]:text-4xl short:text-3xl">{won.length} huy hiệu mới!</h1>
      <ul className="mt-6 space-y-4 short:mt-4">
        {won.map((b) => (
          <li key={b.id} className="flex items-center gap-4 rounded-2xl border-[2.5px] border-ink bg-card p-4 pb-5 shadow-[0_4px_0_0_var(--color-ink)]">
            <Medal badge={b} small />
            <div className="min-w-0">
              <p className="font-display text-xl font-extrabold leading-tight">{b.name}</p>
              <p className="mt-0.5">{b.how}</p>
              <Next badge={b} all={all} className="mt-1 text-sm text-ink-soft" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
