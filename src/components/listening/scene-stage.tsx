"use client";

import { LoaderCircle, Play, RotateCcw, Snail, Square } from "lucide-react";
import type { Scene } from "@/lib/practice";
import { canHear, onItsWay, type SceneControl } from "./use-scene-player";

/** Each person of a scene has a colour, on their name and on what they say. */
const PEOPLE = ["bg-tangerine", "bg-grape", "bg-leaf", "bg-sun", "bg-sky-deep"];
export const peopleOf = (scene: Scene): string[] => [...new Set(scene.lines.map((l) => l.who))];
export const toneOf = (scene: Scene, who: string): string => PEOPLE[peopleOf(scene).indexOf(who) % PEOPLE.length];

/** How long each line is, against the others: from the recording, else by its words. */
const lengthOf = (scene: Scene, i: number): number => {
  const at = scene.sound?.times[i];
  return at ? at[1] - at[0] : scene.lines[i].en.split(/\s+/).length * 0.45 + 0.7;
};

/** The names of who is talking: the one speaking now is lit. */
function Names({ scene, from, to, player }: { scene: Scene; from: number; to: number; player: SceneControl }) {
  const here = new Set(scene.lines.slice(from, to).map((l) => l.who));
  const now = player.playing ? scene.lines[player.line]?.who : undefined;
  return (
    <ul className="-mx-1 flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5" aria-label="Người nói">
      {peopleOf(scene)
        .filter((who) => here.has(who))
        .map((who) => (
          <li
            key={who}
            className={`flex min-w-0 items-center gap-1.5 rounded-full border-2 px-1.5 text-sm font-bold leading-6 transition-colors duration-150 min-[22rem]:px-2 ${who === now ? "border-ink bg-sun" : "border-transparent text-ink-soft"}`}
          >
            <span aria-hidden className={`size-2.5 shrink-0 rounded-full border border-ink ${toneOf(scene, who)}`} />
            <span className="truncate">{who}</span>
            {who === now && <span className="sr-only"> đang nói</span>}
          </li>
        ))}
    </ul>
  );
}

/** The stretch as one bar, cut where the lines are: whose turn each is, how long, and how far the sound has come. */
function Strip({ scene, from, to, player }: { scene: Scene; from: number; to: number; player: SceneControl }) {
  const { line, done, source, ended } = player;
  return (
    <div aria-hidden className="flex h-3.5 gap-[3px]">
      {scene.lines.slice(from, to).map((l, k) => {
        const i = from + k;
        // the device's voice does not say how far it is: its line is simply lit
        const share = ended ? 1 : line < 0 || i > line ? 0 : i < line || source === "device" ? 1 : done;
        return (
          <span key={i} className="relative min-w-1.5 overflow-hidden rounded-full border-2 border-ink bg-card" style={{ flex: `${lengthOf(scene, i)} 1 0` }}>
            <span className={`absolute inset-y-0 left-0 ${toneOf(scene, l.who)} ${share > 0 && share < 1 ? "transition-[width] duration-150 ease-linear" : ""}`} style={{ width: `${share * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}

const statusOf = (scene: Scene, { source, cut, playing }: SceneControl): string => {
  if (source === "loading") return "Đang tải tiếng…";
  if (source === "slow") return "Mạng chậm, chờ thêm chút nhé.";
  if (source === "none") return scene.sound ? "Không tải được tiếng." : "Máy này chưa đọc to được.";
  if (cut && !playing) return "Đã dừng giữa chừng. Bấm để nghe tiếp.";
  if (source === "device") return "Giọng của máy bạn";
  return scene.real ? "Giọng người thật, trích từ VOA" : "Giọng máy";
};

/** Slower, and back again. */
export function SlowButton({ player }: { player: SceneControl }) {
  return (
    <button
      type="button"
      onClick={() => player.setSlow(!player.slow)}
      disabled={!canHear(player)}
      aria-pressed={player.slow}
      aria-label="Nghe chậm"
      title="Nghe chậm"
      className={`grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ink disabled:opacity-40 short:size-9 ${player.slow ? "bg-sun" : "bg-card hover:bg-sky"}`}
    >
      <Snail className="size-6" aria-hidden />
    </button>
  );
}

/**
 * Where a scene is heard: its picture when the screen is tall enough, who is talking, the bar of its lines, and the
 * button to play it. `from`, `to`: only some of its lines.
 */
export function SceneStage({ scene, from = 0, to = scene.lines.length, player, context = false }: { scene: Scene; from?: number; to?: number; player: SceneControl; context?: boolean }) {
  const ready = canHear(player);
  const waiting = onItsWay(player);
  const status = statusOf(scene, player);
  const middle = !player.playing && !player.ended && player.line >= 0;
  const label = player.playing ? "Dừng" : waiting ? "Đang tải tiếng" : middle ? "Nghe tiếp" : player.started ? "Nghe lại" : "Nghe";
  const Icon = player.playing ? Square : waiting ? LoaderCircle : player.started && !middle ? RotateCcw : Play;
  return (
    <div className="overflow-hidden rounded-[1.25rem] border-[2.5px] border-ink bg-card">
      {scene.picture && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={scene.picture} alt="" width={800} height={450} decoding="async" className="hidden h-32 w-full border-b-[2.5px] border-ink object-cover object-[50%_30%] [@media(min-height:44rem)]:block [@media(min-height:52rem)]:h-44 short:!hidden" />
      )}
      <div className="p-3 sm:p-4 short:p-2">
        {context && <p className="mb-2.5 text-sm font-medium leading-snug text-ink-soft sm:text-base short:mb-1.5">{scene.context}</p>}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (player.playing ? player.stop() : middle ? player.resume() : player.play(from, to))}
            disabled={!ready}
            aria-label={label}
            className="grid size-14 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-tangerine shadow-[0_4px_0_0_var(--color-ink)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] disabled:cursor-not-allowed disabled:bg-sky disabled:text-ink-soft short:size-11"
          >
            <Icon className={`size-6 ${player.playing ? "fill-ink" : ""} ${waiting ? "animate-spin" : ""} ${Icon === Play ? "ml-0.5 fill-ink" : ""}`} strokeWidth={2.5} aria-hidden />
          </button>
          <div className="min-w-0 flex-1 space-y-1">
            <Names scene={scene} from={from} to={to} player={player} />
            <Strip scene={scene} from={from} to={to} player={player} />
            <p role="status" className="min-h-5 text-sm font-medium leading-5 text-ink-soft">
              {status}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
