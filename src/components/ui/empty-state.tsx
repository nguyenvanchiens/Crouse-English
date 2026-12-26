import type { ReactNode } from "react";

/** `heading`: h1 where the box is all there is on the page. */
export function EmptyState({ title, body, heading: Heading = "h2", children }: { title: string; body: string; heading?: "h1" | "h2"; children?: ReactNode }) {
  return (
    <div className="clay mx-auto max-w-2xl px-6 py-12 text-center sm:px-10">
      <Heading className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{title}</Heading>
      <p className="mx-auto mt-3 max-w-lg text-lg text-ink-soft">{body}</p>
      {children && <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
