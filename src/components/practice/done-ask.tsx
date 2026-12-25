import type { ReactNode } from "react";
import { hourText, remindChoices } from "@/lib/done-text";
import type { ReminderHour } from "@/lib/reminder";

/** A question with a few answers large enough for a thumb, one of them chosen beforehand; side by side on a phone held sideways. */
function Ask<T extends string | number>({ title, line, label, value, onChange, answers }: {
  title: string;
  line: string;
  /** what the answers are, read out */
  label: string;
  value: T;
  onChange: (v: T) => void;
  answers: { value: T; says: ReactNode }[];
}) {
  return (
    <div className="mx-auto w-full max-w-md short:max-w-xl">
      <h1 className="text-balance text-center font-display text-3xl font-extrabold leading-tight short:text-2xl">{title}</h1>
      <p className="mt-2 text-balance text-center text-ink-soft">{line}</p>
      <div role="radiogroup" aria-label={label} className="mt-5 grid gap-2.5 short:mt-3 short:auto-cols-fr short:grid-flow-col">
        {answers.map((a) => (
          <button
            key={a.value}
            type="button"
            role="radio"
            aria-checked={value === a.value}
            onClick={() => onChange(a.value)}
            className={`flex min-h-13 items-center justify-between gap-2 rounded-2xl border-[2.5px] border-ink px-5 text-lg font-semibold transition-[transform,box-shadow] short:min-h-14 short:flex-col short:justify-center short:gap-0 short:px-2 short:py-1.5 ${
              value === a.value ? "translate-y-[2px] bg-sun shadow-[0_2px_0_0_var(--color-ink)]" : "bg-card shadow-[0_4px_0_0_var(--color-ink)] hover:bg-sky"
            }`}
          >
            {a.says}
          </button>
        ))}
      </div>
    </div>
  );
}

const NUMBER = "font-display text-xl font-extrabold";

/** When the learner goes on tomorrow: asked on the first day, while the lesson is still warm. */
export function RemindStep({ now, value, onChange }: { now: Date; value: ReminderHour; onChange: (h: ReminderHour) => void }) {
  return (
    <Ask
      title="Mai mấy giờ bạn học tiếp?"
      line="Lịch trên điện thoại sẽ nhắc bạn. Không cần tài khoản, tắt lúc nào cũng được."
      label="Giờ nhắc học"
      value={value}
      onChange={onChange}
      answers={remindChoices(now).map(({ hour, label }) => ({
        value: hour,
        says: (
          <>
            <span className="short:text-sm">{label}</span>
            <span className={NUMBER}>{hourText(hour)}</span>
          </>
        ),
      }))}
    />
  );
}

const GOALS: [number, string][] = [
  [5, "Nhẹ nhàng"],
  [10, "Vừa phải"],
  [15, "Nghiêm túc"],
  [20, "Quyết tâm"],
];

export function GoalStep({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <Ask
      title="Mỗi ngày bạn muốn học bao lâu?"
      line="Mục tiêu nhỏ mà đều đặn hiệu quả hơn học dồn. Đổi lúc nào cũng được."
      label="Mục tiêu mỗi ngày"
      value={value}
      onChange={onChange}
      answers={GOALS.map(([minutes, label]) => ({
        value: minutes,
        says: (
          <>
            <span className={NUMBER}>{minutes} phút</span>
            <span className="text-ink-soft short:text-sm">{label}</span>
          </>
        ),
      }))}
    />
  );
}
