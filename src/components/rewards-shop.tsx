"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Award, Check, Coins, Snowflake } from "lucide-react";
import { REWARDS, rewardById } from "@/content/rewards";
import { MAX_FREEZES, POINTS, balance, canBuy, type Reward, type RewardKind } from "@/lib/points";
import { SESSION_XP } from "@/lib/practice";
import { displayStreak, todayKey } from "@/lib/progress-core";
import { progress, useProgress } from "@/lib/progress";
import { formatDateVi } from "@/lib/format";
import { TWICE_MS } from "@/lib/twice";
import { PersistNotice } from "@/components/ui/persist-notice";
import { Avatar } from "@/components/points";

const GROUPS: { kind: RewardKind; title: string; hint: string }[] = [
  { kind: "freeze", title: "Thẻ đóng băng chuỗi", hint: "Món hữu ích nhất: giữ thói quen học mỗi ngày kể cả khi lỡ nghỉ một hôm." },
  { kind: "avatar", title: "Ảnh đại diện", hint: "Hiện ở trang Khóa học của tôi." },
  { kind: "title", title: "Danh hiệu", hint: "Hiện dưới tên bạn ở trang Khóa học của tôi và trên chứng chỉ." },
  { kind: "frame", title: "Khung chứng chỉ", hint: "Đổi viền cho mọi chứng chỉ bạn nhận." },
];

const FRAME_SWATCH: Record<string, string> = {
  "frame-silver": "border-slate-400",
  "frame-gold": "border-amber-500",
  "frame-jade": "border-emerald-600",
};

const EARN_RULES: [string, string][] = [
  ["Học xong một bài (lần đầu)", `+${POINTS.lesson}`],
  ["Xong bài ôn tập chương (lần đầu)", `+${POINTS.review}`],
  ["Điểm của bài đạt 80% / 100%", `+${POINTS.score80} / +${POINTS.score80 + POINTS.score100}`],
  ["Vượt qua bài kiểm tra cuối khóa", `+${POINTS.finalPass}`],
  ["Ngày học đầu tiên trong ngày", `+${POINTS.firstOfDay}`],
  [`Mỗi lượt luyện hoặc ôn / đúng hết cả lượt (tối đa ${POINTS.sessionDailyCap} mỗi ngày)`, `+${SESSION_XP.done} / +${SESSION_XP.done + SESSION_XP.perfect}`],
  [`Mỗi từ nhớ được khi ôn bằng thẻ từ (tối đa ${POINTS.vocabDailyCap} mỗi ngày)`, `+${POINTS.vocab}`],
  ["Chuỗi 7 / 30 / 100 ngày học liên tiếp", `+${POINTS.streak[7]} / +${POINTS.streak[30]} / +${POINTS.streak[100]}`],
  ["Làm bài kiểm tra trình độ (lần đầu)", `+${POINTS.placement}`],
];

/** What stands under a reward's name: its price and what is still missing, or that it is yours. */
function standing(status: ReturnType<typeof canBuy>, equipped: boolean, cost: number, have: number) {
  if (status === "owned") return equipped ? "Đang dùng" : "Đã đổi";
  if (status === "max-freezes") return `Đã đủ ${MAX_FREEZES} thẻ`;
  return status === "too-poor" && have > 0 ? `${cost} điểm, còn thiếu ${cost - have}` : `${cost} điểm`;
}

export function RewardsShop() {
  const { state, ready } = useProgress();
  const [notice, setNotice] = useState<string | null>(null);
  const last = useRef(-Infinity);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  if (!ready)
    return (
      // as tall as a screen: the footer is not seen first and then pushed away
      <div className="mt-10 min-h-dvh" aria-hidden>
        <div className="clay h-64 animate-pulse bg-card" />
      </div>
    );

  const points = state.points;
  const rewards = state.rewards;
  const have = balance(points);
  const title = rewardById(rewards.title);
  const streak = displayStreak(state.streak, todayKey(), rewards.freezes);

  /** The second of a double tap neither buys another nor takes off what the first has just bought. */
  function press(e: MouseEvent, r: Reward) {
    if (e.timeStamp - last.current < TWICE_MS) return;
    last.current = e.timeStamp;
    const status = canBuy(points, rewards, r);
    if (status === "ok") {
      progress.buyReward(r);
      setNotice(r.kind === "freeze" ? `Đã đổi ${r.name}. Bạn đang có ${rewards.freezes + 1} thẻ.` : `Đã đổi và dùng ngay: ${r.name}.`);
    } else if (status === "owned" && r.kind !== "freeze") progress.equipReward(r.kind, rewards[r.kind] === r.id ? null : r.id);
  }

  return (
    <div className="mt-10 space-y-12">
      <PersistNotice />
      <section className="clay flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8" aria-label="Điểm của bạn">
        <div className="flex items-center gap-4">
          <Avatar id={rewards.avatar} size="size-16" />
          <div>
            <p className="font-display text-xl font-bold">{state.learnerName ?? "Bạn"}</p>
            {title && <p className="font-semibold text-grape">{title.name}</p>}
            <p className="mt-1 flex items-center gap-1 text-ink-soft">
              <Snowflake className="size-4 shrink-0" aria-hidden /> {rewards.freezes}/{MAX_FREEZES} thẻ đóng băng · chuỗi {streak} ngày
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="flex items-center gap-2 font-display text-5xl font-extrabold sm:justify-end">
            <Coins className="size-10 text-tangerine-deep" aria-hidden />
            <span className="tabular-nums">{have.toLocaleString("vi-VN")}</span>
          </p>
          <p className="text-ink-soft">điểm có thể đổi (đã tích {points.earned.toLocaleString("vi-VN")}, đã dùng {points.spent.toLocaleString("vi-VN")})</p>
        </div>
      </section>

      {/* below the header wherever on the page the button was; it takes no room, so nothing moves under the finger */}
      <div role="status" className="pointer-events-none sticky top-24 z-30 mt-0 h-0">
        {notice && <p className="rise absolute inset-x-0 top-0 rounded-2xl border-2 border-ink bg-leaf-soft px-4 py-3 font-semibold">{notice}</p>}
      </div>

      <section aria-labelledby="earn">
        <h2 id="earn" className="font-display text-3xl font-extrabold">Cách kiếm điểm</h2>
        <p className="mt-2 text-ink-soft">Mỗi thành tích chỉ được tính một lần, nên học lại một bài không cộng thêm điểm. Học đều mỗi ngày là cách tích nhanh nhất.</p>
        <div className="mt-5 rounded-2xl border-[2.5px] border-ink bg-card">
          <table className="w-full border-collapse text-left">
            <tbody>
              {EARN_RULES.map(([what, pts]) => (
                <tr key={what} className="border-b border-ink/15 last:border-0">
                  <td className="px-4 py-2.5">{what}</td>
                  <td className="px-4 py-2.5 text-right font-display font-bold sm:whitespace-nowrap">{pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {GROUPS.map((g) => (
        <section key={g.kind} aria-labelledby={`shop-${g.kind}`}>
          <h2 id={`shop-${g.kind}`} className="scroll-mt-24 font-display text-3xl font-extrabold">{g.title}</h2>
          <p className="mt-2 text-ink-soft">{g.hint}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4">
            {REWARDS.filter((r) => r.kind === g.kind).map((r) => {
              const status = canBuy(points, rewards, r);
              const equipped = r.kind !== "freeze" && rewards[r.kind] === r.id;
              return (
                <li key={r.id} className="clay flex items-center gap-3 p-4 sm:p-5">
                  {r.kind === "avatar" && <Avatar id={r.id} size="size-12" />}
                  {r.kind === "freeze" && (
                    <span className="grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-sky" aria-hidden>
                      <Snowflake className="size-6" />
                    </span>
                  )}
                  {r.kind === "frame" && <span className={`size-12 shrink-0 rounded-xl border-[6px] bg-card ${FRAME_SWATCH[r.id]}`} aria-hidden />}
                  {r.kind === "title" && (
                    <span className="grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-sun" aria-hidden>
                      <Award className="size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold leading-tight">{r.name}</p>
                    <p className="flex items-center gap-1 font-semibold text-ink-soft">
                      {status === "owned" ? <Check className="size-4 text-leaf" aria-hidden /> : <Coins className="size-4 text-tangerine-deep" aria-hidden />}
                      {standing(status, equipped, r.cost, have)}
                    </p>
                    <p className="mt-1 text-ink-soft">
                      {r.description}
                      {r.kind === "freeze" && rewards.freezes > 0 && ` Bạn đang có ${rewards.freezes} thẻ.`}
                    </p>
                  </div>
                  {(status === "ok" || status === "owned") && (
                    <button type="button" className={`btn shrink-0 ${status === "ok" ? "btn-primary" : "btn-ghost"} px-4`} onClick={(e) => press(e, r)}>
                      {status === "ok" ? "Đổi" : equipped ? "Bỏ" : "Dùng"}
                      <span className="sr-only"> {r.name}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section aria-labelledby="history">
        <h2 id="history" className="font-display text-3xl font-extrabold">Lịch sử điểm</h2>
        {points.log.length === 0 ? (
          <p className="mt-3 text-ink-soft">Chưa có gì. Học xong bài đầu tiên để nhận điểm.</p>
        ) : (
          <ul className="mt-5 divide-y divide-ink/15 rounded-2xl border-[2.5px] border-ink bg-card">
            {points.log.slice(0, 20).map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-4 px-4 py-2.5">
                <span>
                  {e.reason}
                  <span className="ml-2 text-sm text-ink-soft">{formatDateVi(e.at)}</span>
                </span>
                <span className={`font-display font-bold tabular-nums ${e.amount < 0 ? "text-ink-soft" : ""}`}>
                  {e.amount > 0 ? `+${e.amount}` : e.amount === 0 ? "" : e.amount}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
