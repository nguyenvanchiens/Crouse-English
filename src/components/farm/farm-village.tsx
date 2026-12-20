"use client";

/**
 * The village's dialogs: building the next house (and meeting who moves in), telling a villager their job in
 * English, the call for help when a villager brings a watering word to the learner, and the word that the
 * villagers have no coins left for seeds.
 */
import { HOUSES, JOB_LINES, NIGHT_WORDS, VILLAGE_SPARE, VILLAGERS, WORKDAY, type NightWord, type VillagerJob } from "@/content/farm";
import { SayButton } from "./farm-parts";
import { FarmerPreview } from "./farm-world";

/** one of the sentences offered for telling a villager what to do: a job, or at night one more hour or good night */
export interface JobOption { job: VillagerJob | NightWord; en: string; vi: string }
/** what is said for a job or a word of the night, and the answer to it */
export const wordsOf = (job: VillagerJob | NightWord) => (job === "overtime" || job === "night" ? NIGHT_WORDS[job] : JOB_LINES[job]);
/** where a villager is in their day */
export type Duty = "day" | "asleep" | "late";
/** a talk with a villager: what they asked, the sentences offered, and the one picked */
export interface VillagerTalk { i: number; line: { en: string; vi: string }; options: JobOption[]; picked: number | null }

/** the next house: who moves in, what it costs and what it needs */
export function BuildPanel({
  i,
  level,
  coins,
  onBuild,
  onEarn,
}: {
  i: number;
  level: number;
  coins: number;
  onBuild: () => void;
  onEarn: () => void;
}) {
  const who = VILLAGERS[i];
  const house = HOUSES[i];
  if (!who || !house) return <p>Đã xây hết nhà trong xóm.</p>;
  const locked = level < house.unlock;
  const short = house.price - coins;
  return (
    <div className="space-y-4">
      <p className="text-ink-soft">
        {house.row === "garden"
          ? "Người làm vườn sẽ tự nhổ cỏ, dọn đá, chặt cây non, rồi xếp gỗ và đá cạnh nhà để bạn bán ở sạp."
          : house.row === "orchard"
          ? "Người dọn đến sẽ tự hái quả chín (táo, cam, chanh, đào) và cất vào kho để giao cho khách."
          : "Người dọn đến sẽ tự thu hoạch, gieo hạt và cho vật nuôi ăn. Khi cây cần tưới, họ mang câu hỏi từ vựng về cho bạn."}
      </p>
      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-ink bg-[#86cf62] p-3 sm:flex-row sm:gap-4">
        <FarmerPreview look={who.look} who={who.id} label={who.name} />
        <div className="w-full min-w-0 flex-1 rounded-xl border-2 border-ink bg-card p-3">
          <p className="font-display text-lg font-bold">{who.name}</p>
          <div className="mt-1 flex items-start gap-2">
            <p lang="en" className="min-w-0 flex-1 font-semibold">
              {who.hello.en}
            </p>
            <SayButton text={who.hello.en} />
          </div>
          <p className="mt-1 text-sm text-ink-soft">{who.hello.vi}</p>
        </div>
      </div>
      {locked ? (
        <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2 font-semibold">🔒 Cần nông trại cấp {house.unlock} để xây nhà này (bạn đang cấp {level}).</p>
      ) : (
        short > 0 && (
          <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2 font-semibold">
            Còn thiếu {short} xu.{" "}
            <button type="button" onClick={onEarn} className="underline underline-offset-4">
              Kiếm xu nhanh
            </button>
          </p>
        )
      )}
      <button type="button" disabled={locked || short > 0} onClick={onBuild} className="btn btn-primary w-full disabled:opacity-60">
        🏡 Xây nhà · {house.price} xu
      </button>
    </div>
  );
}

/** a villager asks what to do; the learner picks the English sentence that says it, and hears it understood */
export function VillagerPanel({ talk, job, duty, onPick, onClose }: { talk: VillagerTalk; job: VillagerJob; duty: Duty; onPick: (k: number) => void; onClose: () => void }) {
  const who = VILLAGERS[talk.i];
  const picked = talk.picked === null ? null : talk.options[talk.picked];
  const now = JOB_LINES[job];
  const night = talk.options.some((o) => o.job === "overtime" || o.job === "night");
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-ink bg-[#86cf62] p-3 sm:flex-row sm:gap-4">
        <FarmerPreview look={who.look} who={who.id} label={who.name} />
        <div className="w-full min-w-0 flex-1 rounded-xl border-2 border-ink bg-card p-3">
          <div className="flex items-start gap-2">
            <p lang="en" className="min-w-0 flex-1 font-semibold">
              {picked ? wordsOf(picked.job).reply.en : talk.line.en}
            </p>
            <SayButton text={picked ? wordsOf(picked.job).reply.en : talk.line.en} />
          </div>
          <p className="mt-1 text-sm text-ink-soft">{picked ? wordsOf(picked.job).reply.vi : talk.line.vi}</p>
        </div>
      </div>
      <p className="text-sm font-semibold">
        Bây giờ:{" "}
        {job === "rest"
          ? `${now.emoji} đang nghỉ ở nhà`
          : duty === "asleep"
            ? `💤 đang ngủ · làm từ ${WORKDAY.wake}h đến ${WORKDAY.sleep}h`
            : duty === "late"
              ? "⏰ đang làm thêm giờ"
              : `${now.emoji} đang đi làm`}
      </p>
      {talk.options.length > 0 && (
        <div>
          <p className="font-display text-lg font-bold">{night ? "Nhờ làm thêm hay chúc ngủ ngon: chọn câu tiếng Anh" : "Bảo đi làm hay nghỉ: chọn câu tiếng Anh"}</p>
          <p className="text-sm text-ink-soft">
            {night
              ? `Dân làng làm từ ${WORKDAY.wake}h sáng đến ${WORKDAY.sleep}h đêm, rồi đi ngủ. Nhờ làm thêm thì ${who.name} làm thêm ${WORKDAY.overtimeMinutes} phút nữa (mỗi đêm một lần).`
              : HOUSES[talk.i].row === "garden"
              ? `Đi làm thì ${who.name} đi dọn chỗ gần nhất: nhổ cỏ dại, nhặt cành, đập đá, chặt cây mọc hoang. Gỗ và đá xếp cạnh nhà. Nghỉ thì ở nhà, cỏ cứ thế mọc.`
              : HOUSES[talk.i].row === "orchard"
              ? `Đi làm thì ${who.name} hái hết quả chín trong vườn. Nghỉ thì ở nhà, không làm gì.`
              : `Đi làm thì ${who.name} tự lo mọi việc: thu hoạch, gieo đủ loại cây, cho vật nuôi ăn, thu sản phẩm, và mua thêm vật nuôi cho chuồng trống khi còn dư xu (luôn để lại ${VILLAGE_SPARE} xu mua hạt). Nghỉ thì ở nhà, không làm gì.`}
          </p>
          <ul className="mt-3 space-y-2">
            {talk.options.map((o, k) => {
              const chosen = talk.picked === k;
              return (
                <li key={o.job} className="flex items-center gap-2">
                  <button
                    type="button"
                    lang="en"
                    onClick={() => onPick(k)}
                    aria-pressed={chosen}
                    className={`min-h-12 min-w-0 flex-1 rounded-xl border-2 border-ink px-4 py-2 text-left font-semibold ${chosen ? "bg-leaf-soft" : "bg-card hover:bg-sun-soft"}`}
                  >
                    {o.en}
                  </button>
                  <SayButton text={o.en} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div role="status" aria-live="polite">
        {picked && (
          <p className="rounded-xl border-2 border-ink bg-sun-soft px-4 py-2">
            Bạn vừa nói: <span className="font-semibold">“{picked.vi}”</span> → {wordsOf(picked.job).emoji}{" "}
            {picked.job === "overtime" ? `${who.name} làm thêm ${WORKDAY.overtimeMinutes} phút.` : picked.job === "night" ? `${who.name} đi ngủ, sáng mai làm tiếp.` : `${who.name} chuyển sang ${wordsOf(picked.job).label.toLowerCase()}.`}
          </p>
        )}
      </div>
      <button type="button" className="btn btn-primary w-full" onClick={onClose}>
        Xong
      </button>
    </div>
  );
}

/** over the map: a villager waits for the learner to answer a watering word */
export function AskChip({ who, count, onAnswer }: { who: number; count: number; onAnswer: () => void }) {
  const name = VILLAGERS[who]?.name ?? "Người dân";
  return (
    <button
      type="button"
      onClick={onAnswer}
      className="card-in pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl border-2 border-ink bg-sky px-4 py-2 text-left text-sm font-semibold shadow-[0_3px_0_0_var(--color-ink)] hover:bg-sun-soft sm:text-base"
    >
      <span aria-hidden>💧</span>
      <span>
        {name} cần bạn trả lời một từ để tưới cây{count > 1 ? ` (còn ${count} câu)` : ""}
      </span>
      <span className="ml-1 shrink-0 rounded-full border-2 border-ink bg-sun px-3 py-0.5">Trả lời</span>
    </button>
  );
}

/**
 * over the map: the villagers have no coins left for seeds, so the empty plots wait; ways to get some: sell the
 * barn's goods at the stall (when there are any), or earn coins with a few words
 */
export function SeedMoneyChip({ onEarn, onSell }: { onEarn: () => void; onSell?: () => void }) {
  return (
    <div className="card-in pointer-events-auto flex max-w-xl flex-wrap items-center gap-2 rounded-2xl border-2 border-ink bg-sun-soft px-4 py-2 text-sm font-semibold shadow-[0_3px_0_0_var(--color-ink)] sm:text-base">
      <span aria-hidden>🪙</span>
      <span className="min-w-0 flex-1">Hết xu mua hạt giống: người dân không gieo được ô trống</span>
      <span className="flex shrink-0 gap-2">
        {onSell && (
          <button type="button" onClick={onSell} className="rounded-full border-2 border-ink bg-card px-3 py-0.5 hover:bg-sun">
            Bán nông sản
          </button>
        )}
        <button type="button" onClick={onEarn} className="rounded-full border-2 border-ink bg-sun px-3 py-0.5 hover:bg-card">
          Kiếm xu
        </button>
      </span>
    </div>
  );
}
