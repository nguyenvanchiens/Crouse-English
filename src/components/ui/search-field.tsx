"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";

/**
 * The field on top of what is looked up; `label` is read aloud, `hint` stands in the field while it is empty. On a phone
 * the keyboard covers the lower half of the screen: with the first letter the field goes up, what is found stands under it.
 */
export function SearchField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const searching = value.trim() !== "";
  useEffect(() => {
    if (searching && document.activeElement === input.current && window.matchMedia("(pointer: coarse)").matches) {
      input.current!.closest("label")!.scrollIntoView({ behavior: "instant" });
    }
  }, [searching]);

  return (
    <label className="flex max-w-xl scroll-mt-24 items-center gap-3 rounded-full border-[2.5px] border-ink bg-card px-5 py-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-grape">
      <Search className="size-5 shrink-0 text-ink-soft" aria-hidden />
      <span className="sr-only">{label}</span>
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={hint}
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        className="focus-quiet min-h-10 w-full min-w-0 bg-transparent text-lg max-sm:placeholder:text-base max-[22rem]:placeholder:text-sm"
      />
    </label>
  );
}
