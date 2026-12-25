/** One of a few parts to choose from, side by side; the chosen one is dark. */
export function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex min-h-11 min-w-12 items-center justify-center rounded-full border-[2.5px] border-ink px-4 font-semibold transition-colors ${on ? "bg-ink text-card" : "bg-card hover:bg-sun-soft"}`}
    >
      {children}
    </button>
  );
}
