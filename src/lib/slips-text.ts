import type { Slip } from "./slips";

/* What is said of the slips in a learner's text. Apart from lib/slips, which is loaded only when there is a text to look at. */

export const slipsTitle = (n: number): string => (n === 0 ? "Không thấy lỗi thường gặp nào" : n === 1 ? "Có 1 chỗ nên sửa" : `Có ${n} chỗ nên sửa`);

/** The text with one slip put right; null where the learner has to say it in their own words. */
export function fixedText(text: string, { from, to, better }: Pick<Slip, "from" | "to" | "better">): string | null {
  if (better === null || better.includes("…") || /[/(]/.test(better)) return null;
  const all = text.normalize("NFC");
  const after = all.slice(to);
  return better === "" ? all.slice(0, from).trimEnd() + (/^\s*[.,!?]/.test(after) ? after.trimStart() : ` ${after.trimStart()}`) : all.slice(0, from) + better + after;
}
