import Link from "next/link";

/** `full`: with its name on the smallest phone too, where the header has no room for it. */
export function Logo({ full = false }: { full?: boolean }) {
  return (
    <Link href="/" className="-my-0.5 flex min-h-11 min-w-11 items-center gap-2 rounded-xl" aria-label="Crouse English, về trang chủ">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink bg-tangerine font-display text-xl font-extrabold shadow-[0_3px_0_0_var(--color-ink)]">
        Cr
      </span>
      <span className={`whitespace-nowrap font-display text-lg font-bold leading-none sm:text-xl ${full ? "" : "max-[379px]:hidden"}`}>
        Crouse <span className="text-ink-soft">English</span>
      </span>
    </Link>
  );
}
