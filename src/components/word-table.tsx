"use client";

import { Volume2 } from "lucide-react";
import { speak, useSpeechSupport } from "@/lib/speech";

export interface WordRow {
  word: string;
  ipa: string;
  meaning: string;
  example?: string;
  /** what the example means */
  exampleVi?: string;
}

/** Words with their sound and meaning, and their example where there is one: a table from sm up, on a phone each word a small card. */
export function WordTable({ words }: { words: readonly WordRow[] }) {
  const { tts } = useSpeechSupport();
  const examples = words.some((w) => w.example);
  return (
    <table className="w-full border-collapse text-left max-sm:block">
      <thead className="max-sm:sr-only">
        <tr className="border-b-2 border-ink">
          <th scope="col" className="py-2 pr-3 font-display">Từ</th>
          <th scope="col" className="py-2 pr-3 font-display">Phiên âm</th>
          <th scope="col" className="py-2 pr-3 font-display">Nghĩa</th>
          {examples && <th scope="col" className="py-2 font-display">Ví dụ</th>}
        </tr>
      </thead>
      <tbody className="max-sm:block">
        {words.map((w) => (
          <tr key={w.word} className="border-b border-ink/15 align-top last:border-0 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:py-2.5">
            <td className="py-1 pr-3 max-sm:p-0">
              <button
                type="button"
                onClick={() => speak(w.word)}
                disabled={!tts}
                className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-left font-semibold hover:bg-sun-soft hover:text-tangerine-deep max-sm:font-display max-sm:text-lg"
              >
                <Volume2 className="size-4 shrink-0" aria-hidden />
                <span lang="en">{w.word}</span>
                <span className="sr-only">, bấm để nghe</span>
              </button>
            </td>
            <td className="py-3 pr-3 text-ink-soft max-sm:p-0">{w.ipa}</td>
            <td className="py-3 pr-3 max-sm:w-full max-sm:p-0 max-sm:font-medium">{w.meaning}</td>
            {examples && (
              <td className="py-3 max-sm:w-full max-sm:p-0 max-sm:pt-0.5 max-sm:text-[0.9375rem]">
                <span lang="en" className="block">{w.example}</span>
                {w.exampleVi && <span className="block text-ink-soft">{w.exampleVi}</span>}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
