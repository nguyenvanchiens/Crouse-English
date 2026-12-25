"use client";

import type { ReactNode } from "react";
import { LoaderCircle, Phone, Play, RotateCcw, Snail, Square } from "lucide-react";
import { facesIn } from "@/content/pictures";
import type { Scene } from "@/lib/practice";
import { whoSays } from "@/lib/scene-credit";
import { faceLevel, initialOf, nameRooms } from "@/lib/scene-faces";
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

/** Who is speaking now. */
const speaking = (scene: Scene, player: SceneControl) => (player.playing ? scene.lines[player.line]?.who : undefined);
/** A name under its face; the one of who is speaking is lit. */
const tag = (lit: boolean) => `flex items-center gap-1 rounded-full border-2 border-ink px-1.5 text-sm font-bold leading-[1.375rem] transition-colors duration-150 ${lit ? "bg-sun" : "bg-card"}`;
const Speaking = () => <span className="sr-only"> đang nói</span>;

/**
 * The drawing of a conversation, each name under its face; it stands in a box that is a container (`@container`). It
 * may be cut above and below, never at the sides, where the names would leave their faces; cut to a strip it shows the
 * faces, in the room over the names.
 */
export function SceneDrawing({ scene, player, className }: { scene: Scene; player: SceneControl; className: string }) {
  const people = peopleOf(scene);
  const faces = facesIn(scene.picture).filter((f) => people.includes(f.who));
  const rooms = nameRooms(faces);
  const now = speaking(scene, player);
  const strip = `50% clamp(100cqh - 56.25cqw, (100cqh - 2.25rem) / 2 - ${0.5625 * faceLevel(faces)}cqw, 0px)`;
  return (
    <div className={`relative overflow-hidden bg-sky-deep [container-type:size] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={scene.picture} alt="" width={800} height={450} decoding="async" className="absolute inset-0 size-full object-cover" style={{ objectPosition: strip }} />
      <ul aria-label="Người nói" className="absolute inset-0">
        {faces.map(({ who, at, phone }, i) => {
          const { from, to } = rooms[i];
          return (
            <li
              key={who}
              className={`absolute bottom-1.5 left-0 @max-[17rem]:text-xs @max-[17rem]:leading-5 ${tag(who === now)}`}
              style={{ maxWidth: `calc(${to - from}cqw - 10px)`, transform: `translateX(clamp(${from}cqw + 5px, ${at}cqw - 50%, ${to}cqw - 100% - 5px))` }}
            >
              <span aria-hidden className={`size-2.5 shrink-0 rounded-full border border-ink ${toneOf(scene, who)}`} />
              {phone && <Phone className="size-3.5 shrink-0" strokeWidth={2.5} aria-label="qua điện thoại:" />}
              <span className="truncate">{who}</span>
              {who === now && <Speaking />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Real people are not drawn: a circle for each who speaks here, with a letter, in the colour of what they say. */
function SceneCircles({ scene, from, to, player, className }: { scene: Scene; from: number; to: number; player: SceneControl; className: string }) {
  const here = new Set(scene.lines.slice(from, to).map((l) => l.who));
  const now = speaking(scene, player);
  return (
    <div className={`bg-sky-deep [container-type:size] ${className}`}>
      <ul aria-label="Người nói" className="flex h-full items-center justify-evenly px-1">
        {peopleOf(scene)
          .filter((who) => here.has(who))
          .map((who) => (
            <li key={who} className="flex min-w-0 flex-col items-center">
              <span
                aria-hidden
                className={`grid size-[clamp(2.75rem,min(45cqh,20cqw),5rem)] place-items-center rounded-full border-[2.5px] border-ink font-display text-[clamp(1.25rem,20cqh,2.25rem)] font-extrabold ${toneOf(scene, who)} ${toneOf(scene, who) === "bg-grape" ? "text-card" : ""}`}
              >
                {initialOf(who)}
              </span>
              <span className={`relative -mt-1.5 max-w-full ${tag(who === now)}`}>
                <span className="truncate">{who}</span>
                {who === now && <Speaking />}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

/** The stretch as one bar, cut where the lines are: whose turn each is, how long, and how far the sound has come. */
function Strip({ scene, from, to, player }: { scene: Scene; from: number; to: number; player: SceneControl }) {
  const { line, done, source, ended } = player;
  // a whole conversation on a phone: lower and with thin edges, or its short lines look like a row of rings
  const many = to - from > 8;
  return (
    <div aria-hidden className={`flex h-3 ${many ? "gap-0.5 sm:gap-[3px]" : "gap-[3px]"}`}>
      {scene.lines.slice(from, to).map((l, k) => {
        const i = from + k;
        // the device's voice does not say how far it is: its line is simply lit
        const share = ended ? 1 : line < 0 || i > line ? 0 : i < line || source === "device" ? 1 : done;
        return (
          <span key={i} className={`relative min-w-1.5 overflow-hidden border-ink bg-card ${many ? "h-2 self-center rounded-[3px] border sm:h-full sm:rounded-full sm:border-2" : "rounded-full border-2"}`} style={{ flex: `${lengthOf(scene, i)} 1 0` }}>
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
  return whoSays(scene);
};

const INTRO = "px-3 pt-2 text-[0.9375rem] font-medium leading-snug text-ink-soft max-[22.5rem]:text-sm sm:text-base sm:leading-snug";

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

/** The drawing gives way before anything else does, down to a strip in which the faces are still seen. */
const GIVES_WAY = "min-h-[4.5rem] shrink-[99] basis-44 max-h-[56.25cqw] border-b-[2.5px] border-ink";

/**
 * Where a scene is heard: who is talking, drawn or as circles; the button to play it, its lines as a bar, and the
 * snail. `from`, `to`: only some of its lines. `intro`: said before it. `words`: its lines in writing, in the place of
 * the drawing, where they scroll. `say`: beside the button, in place of whose voice it is; the bar keeps its height
 * whatever stands there. `whole`: on a wide screen, all of the drawing, beside the question.
 */
export function SceneStage({
  scene,
  from = 0,
  to = scene.lines.length,
  player,
  intro,
  words,
  say,
  whole = false,
}: {
  scene: Scene;
  from?: number;
  to?: number;
  player: SceneControl;
  intro?: string;
  words?: ReactNode;
  say?: ReactNode;
  whole?: boolean;
}) {
  const ready = canHear(player);
  const waiting = onItsWay(player);
  const status = statusOf(scene, player);
  const unwell = !ready || (player.cut && !player.playing);
  const middle = !player.playing && !player.ended && player.line >= 0;
  const label = player.playing ? "Dừng" : waiting ? "Đang tải tiếng" : middle ? "Nghe tiếp" : player.started ? "Nghe lại" : "Nghe";
  const Icon = player.playing ? Square : waiting ? LoaderCircle : player.started && !middle ? RotateCcw : Play;
  const face = `${GIVES_WAY} ${whole ? "lg:basis-[56.25cqw] short:basis-[56.25cqw]" : "sm:basis-64"}`;
  return (
    <div className={`@container flex max-h-full shrink flex-col overflow-hidden rounded-[1.25rem] border-[2.5px] border-ink bg-card ${intro ? "min-h-[12.5rem]" : "min-h-[9.5rem]"}`}>
      {words ? (
        <div className={`relative min-h-[4.5rem] overflow-y-auto overscroll-contain border-b-[2.5px] border-ink ${intro ? "" : "pt-2"}`}>
          {intro && <p className={`${INTRO} border-b-2 border-ink/15 pb-2`}>{intro}</p>}
          {words}
        </div>
      ) : scene.picture ? (
        <SceneDrawing scene={scene} player={player} className={face} />
      ) : (
        <SceneCircles scene={scene} from={from} to={to} player={player} className={face} />
      )}
      {/* with large letters set in the browser: it scrolls, and the bar under it stays whole */}
      {intro && !words && <p className={`${INTRO} min-h-0 shrink overflow-y-auto`}>{intro}</p>}
      <div className="flex shrink-0 items-center gap-3 px-3 py-2.5 short:py-2">
        <button
          type="button"
          onClick={() => (player.playing ? player.stop() : middle ? player.resume() : player.play(from, to))}
          disabled={!ready}
          aria-label={label}
          className="grid size-13 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-tangerine shadow-[0_4px_0_0_var(--color-ink)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-ink)] disabled:cursor-not-allowed disabled:bg-sky disabled:text-ink-soft short:size-11"
        >
          <Icon className={`size-6 ${player.playing ? "fill-ink" : ""} ${waiting ? "animate-spin" : ""} ${Icon === Play ? "ml-0.5 fill-ink" : ""}`} strokeWidth={2.5} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <Strip scene={scene} from={from} to={to} player={player} />
          <div className="mt-1 flex h-9 items-center text-balance text-sm font-medium leading-[1.125rem] text-ink-soft sm:text-base sm:leading-[1.125rem]">
            <p role="status" className={say && !unwell ? "sr-only" : ""}>
              {status}
            </p>
            {!unwell && say}
          </div>
        </div>
        <SlowButton player={player} />
      </div>
    </div>
  );
}
