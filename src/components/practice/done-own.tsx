import { useCallback, useState } from "react";

/** Lines shown of a long message; one that has only one more is shown whole. */
const LINES = 4;

/** What the learner wrote about themselves, given back to them: the first thing on the screen that is theirs. */
export function OwnWords({ lead, sentences }: { lead: string; sentences: string[] }) {
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);
  const measure = useCallback((el: HTMLParagraphElement | null) => {
    if (el) setLong(el.scrollHeight / parseFloat(getComputedStyle(el).lineHeight) > LINES + 1.5);
  }, []);
  return (
    <div className="mt-4 rounded-2xl border-[2.5px] border-ink bg-sun-soft px-4 py-3 text-left shadow-[0_4px_0_0_var(--color-ink)] short:mt-3">
      <p className="font-semibold">{lead}</p>
      <p ref={measure} lang="en" className={`mt-1 break-words font-display text-xl font-bold leading-snug ${long && !open ? "line-clamp-4" : ""}`}>
        {sentences.join(" ")}
      </p>
      {long && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-mb-2 min-h-11 font-semibold underline underline-offset-4">
          {open ? "Thu gọn" : "Xem hết"}
        </button>
      )}
    </div>
  );
}
