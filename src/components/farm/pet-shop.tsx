"use client";

/**
 * The pet shop's counter (each pet with what it is like, its price, and, once bought, a walk or a stay at home)
 * and the pet's lesson: what to tell it, in Vietnamese, and three English commands to pick from.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Coins, Heart, Lock } from "lucide-react";
import { PETS, PET_LOVE, PET_TIME, petById, type PetKind, type PetTrick } from "@/content/pets";
import type { FarmState, OwnedPet } from "@/lib/farm";
import { canAddTime, heartsOf, petTimeLeft, tricksLeft } from "@/lib/farm-pets";
import { makeEarnRound, type EarnQuestion } from "@/lib/farm-earn";
import { speak } from "@/lib/speech";
import { SayButton } from "./farm-parts";
import { petStill } from "./pet-art";
import { onSheetArt, sheetArt } from "./sheet-art";

/** a pet, sitting, drawn big and sharp */
function PetPic({ kind, className = "" }: { kind: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [artReady, setArtReady] = useState(() => sheetArt() !== null);
  useEffect(() => onSheetArt(() => setArtReady(true)), []);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    // the drawn pet sitting once the art has come, else the one drawn in code; the canvas its size, filling its box
    const img = sheetArt()?.pets[kind]?.sit ?? petStill(kind);
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
  }, [kind, artReady]);
  return <canvas ref={ref} width={40} height={34} aria-hidden className={`object-contain object-bottom [image-rendering:pixelated] ${className}`} />;
}

/** a span of time, said shortly: "23 giờ 10 phút", "8 phút" */
export function leftText(ms: number): string {
  const m = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(m / 60);
  return h ? `${h} giờ${m % 60 ? ` ${m % 60} phút` : ""}` : `${m} phút`;
}

/** how long a pet has left with the farmer, as a bar that turns orange, then red, as it runs low */
export function PetTime({ pet, now }: { pet: OwnedPet; now: number }) {
  return <TimeBar left={petTimeLeft(pet, now)} name={pet.name} />;
}

/** the time an animal has left with the farmer, red in its last two hours */
export function TimeBar({ left, name }: { left: number; name: string }) {
  const low = left < PET_TIME.warn;
  return (
    <span className="mt-1 block">
      <span className={`text-sm font-bold ${low ? "text-[#c0392b]" : ""}`}>
        ⏳ <span lang="en">Time left</span> · còn {leftText(left)}
      </span>
      <span className="mt-0.5 block h-2 overflow-hidden rounded-full border border-ink bg-card" role="progressbar" aria-label={`Thời gian còn lại của ${name}`} aria-valuenow={Math.round(left / 60_000)} aria-valuemin={0} aria-valuemax={PET_TIME.max / 60_000}>
        <span className={`block h-full ${low ? "bg-[#e0453a]" : left < PET_TIME.start / 2 ? "bg-tangerine" : "bg-leaf"}`} style={{ width: `${Math.min(100, (left / PET_TIME.max) * 100)}%` }} />
      </span>
    </span>
  );
}

/** a pet's hearts, out of five */
export function Hearts({ pet }: { pet: OwnedPet }) {
  const n = heartsOf(pet);
  const all = PET_LOVE.max / PET_LOVE.heart;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Độ thân thiết ${n} trên ${all} tim`}>
      {Array.from({ length: all }, (_, k) => (
        <Heart key={k} aria-hidden className={`size-4 ${k < n ? "fill-[#f05a7e] text-[#c7385a]" : "text-ink/30"}`} />
      ))}
    </span>
  );
}

export function PetShopPanel({
  farm,
  coins,
  level,
  onBuy,
  onWalk,
  onPlay,
  onEarn,
  onBringBack,
  now,
}: {
  now: number;
  /** a pet whose time ran out, brought home again for its price */
  onBringBack: (i: number) => void;
  farm: FarmState;
  coins: number;
  level: number;
  onBuy: (kind: string, name: string) => void;
  /** a pet to walk with (-1: none) */
  onWalk: (i: number) => void;
  onPlay: (i: number) => void;
  onEarn: (need: number) => void;
}) {
  const [naming, setNaming] = useState<PetKind | null>(null);
  const [name, setName] = useState("");
  if (naming) {
    const short = naming.price - coins;
    const clean = name.trim();
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border-2 border-ink bg-[#d9f2fa] p-3">
          <PetPic kind={naming.id} className="h-[68px] w-20 shrink-0" />
          <p className="font-semibold">
            <span lang="en">What&apos;s your new {naming.en}&apos;s name?</span>
            <span className="block text-sm font-normal text-ink-soft">Bạn muốn đặt tên cho {naming.vi} là gì?</span>
          </p>
          <SayButton text={`What's your new ${naming.en}'s name?`} />
        </div>
        <fieldset>
          <legend className="mb-2 font-semibold">Chọn một tên tiếng Anh, hoặc tự đặt</legend>
          <div className="grid grid-cols-2 gap-2">
            {naming.names.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={clean === n}
                onClick={() => setName(n)}
                className={`min-h-11 rounded-xl border-2 border-ink px-3 font-bold ${clean === n ? "bg-sun" : "bg-card hover:bg-sun-soft"}`}
                lang="en"
              >
                {n}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-sm font-semibold">
            Tên khác
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 16))}
              maxLength={16}
              placeholder="ví dụ: Lucky"
              className="mt-1 block w-full rounded-xl border-2 border-ink bg-card px-3 py-2 text-base font-normal"
            />
          </label>
        </fieldset>
        {short > 0 && (
          <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2 font-semibold">
            Còn thiếu {short} xu.{" "}
            <button type="button" onClick={() => onEarn(naming.price)} className="underline underline-offset-4">
              Kiếm xu nhanh
            </button>
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setNaming(null)} className="btn btn-ghost min-h-11 flex-1">
            Quay lại
          </button>
          <button
            type="button"
            disabled={!clean || short > 0}
            onClick={() => {
              onBuy(naming.id, clean);
              setNaming(null);
            }}
            className="btn btn-primary min-h-11 flex-[2] disabled:opacity-60"
          >
            Mua {clean || naming.en} · {naming.price} xu
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-ink-soft">
        Chọn một bạn nhỏ, đặt tên, bạn ấy đi theo bạn khắp trại. ⏳ Ở <strong>1 ngày</strong>, mỗi câu tiếng Anh đúng <strong>+{PET_TIME.add / 60_000} phút</strong>; hết giờ phải đón về lại.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PETS.map((p) => {
          const i = farm.pets.findIndex((x) => x.kind === p.id);
          const own = farm.pets[i];
          const locked = level < p.unlock;
          return (
            <li key={p.id} className="flex flex-col gap-2 rounded-2xl border-2 border-ink bg-card p-3">
              <div className="flex items-start gap-3">
                <PetPic kind={p.id} className={`h-14 w-16 shrink-0 ${locked ? "opacity-40 grayscale" : ""}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    <span lang="en">{own ? own.name : p.en}</span>{" "}
                    <span className="font-semibold text-ink-soft">· {own ? `${p.en}, ${p.vi}` : p.vi}</span>
                  </p>
                  {own ? <Hearts pet={own} /> : <p className="text-sm text-ink-soft">{p.price} xu</p>}
                  {own && !own.gone && <PetTime pet={own} now={now} />}
                  {own?.gone && <p className="mt-1 text-sm font-bold text-[#c0392b]">🏠 Back at the shop · Hết giờ</p>}
                </div>
                {!locked && <SayButton text={own ? own.name : `a ${p.en}`} label={`Nghe: ${own ? own.name : p.en}`} />}
              </div>
              <p className="text-sm">
                <span lang="en">{p.about.en}</span>
                <span className="block text-ink-soft">{p.about.vi}</span>
              </p>
              <div className="mt-auto flex flex-wrap gap-2">
                {own?.gone ? (
                  coins < p.price ? (
                    <button type="button" onClick={() => onEarn(p.price)} className="btn btn-ghost min-h-10 flex-1 bg-sun px-3 py-1.5 text-sm">
                      <Coins className="size-4" aria-hidden /> Kiếm {p.price - coins} xu để đón {own.name}
                    </button>
                  ) : (
                    <button type="button" onClick={() => onBringBack(i)} className="btn btn-primary min-h-10 flex-1 px-3 py-1.5 text-sm">
                      🏡 Đón {own.name} về · {p.price} xu
                    </button>
                  )
                ) : own ? (
                  <>
                    <button
                      type="button"
                      aria-pressed={farm.petOut === i}
                      onClick={() => onWalk(farm.petOut === i ? -1 : i)}
                      className={`btn min-h-10 flex-1 px-3 py-1.5 text-sm ${farm.petOut === i ? "btn-ghost bg-[#bfe9c8]" : "btn-ghost"}`}
                    >
                      {farm.petOut === i ? "🐾 Đang đi cùng bạn" : "🐾 Dắt đi dạo"}
                    </button>
                    <button type="button" onClick={() => onPlay(i)} className="btn btn-primary min-h-10 flex-1 px-3 py-1.5 text-sm">
                      Ra lệnh
                    </button>
                  </>
                ) : locked ? (
                  <span className="flex items-center gap-1 rounded-full border-2 border-ink/30 px-2.5 py-1 text-sm font-semibold text-ink-soft">
                    <Lock className="size-3.5" aria-hidden /> Mở ở cấp {p.unlock}
                  </span>
                ) : coins < p.price ? (
                  <button type="button" onClick={() => onEarn(p.price)} className="btn btn-ghost min-h-10 flex-1 bg-sun px-3 py-1.5 text-sm">
                    <Coins className="size-4" aria-hidden /> Kiếm {p.price - coins} xu
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setName("");
                      setNaming(p);
                    }}
                    className="btn btn-primary min-h-10 flex-1 px-3 py-1.5 text-sm"
                  >
                    Chọn {p.en} · {p.price} xu
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** a command to teach, with two others to tell it from (commands of other pets) */
export function pickLesson(kind: PetKind, rand: () => number): { trick: PetTrick; options: PetTrick[] } {
  const trick = kind.tricks[Math.floor(rand() * kind.tricks.length)];
  const others = [...new Map(PETS.flatMap((p) => p.tricks).filter((t) => t.en !== trick.en).map((t) => [t.en, t])).values()];
  const wrong: PetTrick[] = [];
  while (wrong.length < 2 && others.length) wrong.push(others.splice(Math.floor(rand() * others.length), 1)[0]);
  const options = [trick, ...wrong];
  for (let k = options.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [options[k], options[j]] = [options[j], options[k]];
  }
  return { trick, options };
}

export function PetTalkPanel({
  pet,
  today,
  rand,
  onRight,
  onWrong,
  now,
  pool,
  onTime,
}: {
  now: number;
  /** the learner's words, for the questions that give the pet more time */
  pool: { w: string; m: string }[];
  /** a word answered, right or not (a right one gives the pet more time) */
  onTime: (word: string, right: boolean) => void;
  pet: OwnedPet;
  today: string;
  rand: () => number;
  /** the right command: the pet shows its trick on the map */
  onRight: (trick: PetTrick) => void;
  onWrong: (picked: PetTrick) => void;
}) {
  const kind = petById(pet.kind)!;
  const [seed, setSeed] = useState(0);
  // a new lesson each time it is asked for again
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lesson = useMemo(() => pickLesson(kind, rand), [kind, seed]);
  const [missed, setMissed] = useState<PetTrick | null>(null);
  const left = tricksLeft(pet, today);
  const ask = lesson.trick.vi.replace("{name}", pet.name);
  const [tab, setTab] = useState<"time" | "tricks">(() => (petTimeLeft(pet, now) < PET_TIME.warn ? "time" : "tricks"));
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-[#d9f2fa] p-3">
        <PetPic kind={pet.kind} className="h-14 w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">
            <span lang="en">{pet.name}</span> <span className="font-semibold text-ink-soft">· {kind.emoji} {kind.vi}</span>
          </p>
          <Hearts pet={pet} />
          <PetTime pet={pet} now={now} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={`Chơi với ${pet.name}`}>
        {(
          [
            ["time", "⏳ More time", "Thêm giờ"],
            ["tricks", "🎓 Tricks", "Dạy trò"],
          ] as const
        ).map(([id, en, vi]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-11 rounded-full border-2 border-ink px-3 text-sm font-bold ${tab === id ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
          >
            {en} <span className="hidden sm:inline">· {vi}</span>
          </button>
        ))}
      </div>
      {tab === "time" ? (
        <TimeQuiz name={pet.name} full={!canAddTime(pet, now)} pool={pool} rand={rand} onTime={onTime} />
      ) : (
      <>
      <p className="text-sm text-ink-soft">{left > 0 ? `Hôm nay còn ${left} lần làm trò được thưởng (+${PET_LOVE.trick} thân thiết, +${PET_LOVE.xp} XP). Đúng cũng +${PET_TIME.add / 60_000} phút.` : `Hôm nay đã thưởng đủ thân thiết; mỗi câu đúng vẫn +${PET_TIME.add / 60_000} phút.`}</p>
      <p className="text-lg font-semibold">{ask}. Bạn nói gì?</p>
      <div className="grid gap-2">
        {lesson.options.map((o) => {
          const wrongPick = missed?.en === o.en;
          const showRight = missed && o.en === lesson.trick.en;
          return (
            <button
              key={o.en}
              type="button"
              disabled={!!missed}
              onClick={() => {
                if (o.en === lesson.trick.en) onRight(o);
                else {
                  setMissed(o);
                  onWrong(o);
                }
              }}
              className={`min-h-12 rounded-xl border-2 border-ink px-4 text-left text-lg font-bold disabled:cursor-default ${
                showRight ? "bg-[#bfe9c8]" : wrongPick ? "bg-[#ffd0d0]" : "bg-card enabled:hover:bg-sun-soft"
              }`}
              lang="en"
            >
              {o.en}
              {missed && (
                <span lang="vi" className="block text-sm font-normal text-ink-soft">
                  {showRight ? "✓ " : wrongPick ? "✗ " : ""}
                  {o.vi.replace("{name}", pet.name)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {missed && (
        <div className="space-y-3">
          <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2">
            {pet.name} nghiêng đầu không hiểu: <span lang="en" className="font-bold">&ldquo;{missed.en}&rdquo;</span> là câu để{" "}
            {lower(missed.vi.replace("{name}", pet.name))}. Câu đúng là{" "}
            <span lang="en" className="font-bold">&ldquo;{lesson.trick.en}&rdquo;</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              setMissed(null);
              setSeed((s) => s + 1);
            }}
            className="btn btn-primary min-h-11 w-full"
          >
            Ra lệnh khác
          </button>
        </div>
      )}
      </>
      )}
    </div>
  );
}

/**
 * More time with a pet: a word of the learner's level, heard and shown, and four meanings to pick from; each right
 * pick gives the pet ten more minutes, and the next word comes. A wrong pick shows the meaning and costs nothing.
 */
/** a word to hear and its meaning to pick: each right one gives an animal ten more minutes */
export function TimeQuiz({ name, full, pool, rand, onTime }: { name: string; full: boolean; pool: { w: string; m: string }[]; rand: () => number; onTime: (word: string, right: boolean) => void }) {
  const make = () => makeEarnRound(pool, 1, rand)[0] ?? null;
  const [q, setQ] = useState<EarnQuestion | null>(make);
  const [picked, setPicked] = useState<string | null>(null);
  const [got, setGot] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (q) speak(q.word);
  }, [q]);
  const next = () => {
    setPicked(null);
    setQ(make());
  };
  if (!q) return <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2">Cần học thêm vài từ để có câu hỏi. Học một bài rồi quay lại nhé.</p>;
  const right = picked === q.meaning;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        Mỗi câu đúng: <strong>+{PET_TIME.add / 60_000} phút</strong> với {name} (tối đa {PET_TIME.max / 3600_000 / 24} ngày).
        {got > 0 && <span className="font-bold text-ink"> Đã thêm {leftText(got * PET_TIME.add)}.</span>}
      </p>
      {full ? (
        <p className="rounded-xl border-2 border-ink bg-[#bfe9c8] px-4 py-2 font-semibold">⏳ {name} đã đủ {PET_TIME.max / 3600_000 / 24} ngày, chưa cần thêm giờ.</p>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-sun-soft px-4 py-3">
            <p lang="en" className="font-display text-2xl font-extrabold">{q.word}</p>
            <SayButton text={q.word} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o) => {
              const isRight = o === q.meaning;
              return (
                <button
                  key={o}
                  type="button"
                  disabled={!!picked}
                  onClick={() => {
                    setPicked(o);
                    onTime(q.word, isRight);
                    if (isRight) {
                      setGot((n) => n + 1);
                      timer.current = window.setTimeout(next, 700);
                    }
                  }}
                  className={`min-h-12 rounded-xl border-2 border-ink px-3 text-left font-bold disabled:cursor-default ${
                    picked && isRight ? "bg-[#bfe9c8]" : picked === o ? "bg-[#ffd0d0]" : "bg-card enabled:hover:bg-sun-soft"
                  }`}
                >
                  {o}
                </button>
              );
            })}
          </div>
          {picked && !right && (
            <div className="space-y-2">
              <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2">
                <span lang="en" className="font-bold">{q.word}</span> nghĩa là <strong>{q.meaning}</strong>. Không sao, thử từ khác nhé.
              </p>
              <button type="button" onClick={next} className="btn btn-primary min-h-11 w-full">
                Từ khác
              </button>
            </div>
          )}
          {picked && right && <p className="text-center font-bold text-[#2f7d32]">✓ +{PET_TIME.add / 60_000} phút ⏳</p>}
        </>
      )}
    </div>
  );
}
