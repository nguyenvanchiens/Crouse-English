import { parseBold } from "@/lib/rich-text";

/** Lecture text with its **bold** parts. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {parseBold(text).map((r, i) =>
        r.bold ? (
          <strong key={i} className="font-bold text-ink">
            {r.text}
          </strong>
        ) : (
          <span key={i}>{r.text}</span>
        ),
      )}
    </>
  );
}
