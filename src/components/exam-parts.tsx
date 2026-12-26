import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import heard from "@/content/audio/tries.json";
import { scenePicture } from "@/content/pictures";
import type { Said, TryPart } from "@/content/tries/types";
import { ExamTry } from "./exam-try";

const recorded = heard as Record<string, { src: string }>;

/** The parts of an exam with what is heard and seen in them, for the browser. */
export function TryParts({ parts, said }: { parts: TryPart[]; said: Record<string, Said> }) {
  const sounds = Object.fromEntries(Object.entries(said).map(([k, lines]) => [k, { src: recorded[k].src, lines: lines.map(([, text]) => text) }]));
  const pictures = Object.fromEntries(parts.flatMap((p) => p.questions.flatMap((q) => (q.picture ? [[q.picture.of, scenePicture(q.picture.of) ?? ""]] : []))));
  return <ExamTry parts={parts} heard={sounds} pictures={pictures} />;
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-balance font-display text-3xl font-extrabold leading-tight">{title}</h2>
      {children}
    </section>
  );
}

/** Pages of others worth going to, each a whole card. */
export function OutLinks({ links }: { links: { href: string; name: string; how: string }[] }) {
  return (
    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noopener noreferrer" className="clay-soft group flex h-full flex-col p-4 hover:bg-sun-soft">
            <span className="flex items-start justify-between gap-3">
              <span className="font-display text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{l.name}</span>
              <ExternalLink className="mt-1 size-4 shrink-0 text-ink-soft" aria-hidden />
            </span>
            <span className="mt-1 text-ink-soft">{l.how}</span>
            <span className="sr-only"> (mở trang mới)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
