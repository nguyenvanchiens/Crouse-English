import { createHash } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import clips from "@/content/audio/clips.json";
import dialogues from "@/content/audio/dialogues.json";
import said from "@/content/audio/said.json";
import tries from "@/content/audio/tries.json";
import { LESSON_PARTS } from "@/content/parts";
import { REAL } from "@/content/real";
import { clipSound, dialogueSound, saidCut } from "./recordings";

/** The mark tools/listening leaves of the words that were said. */
const mark = (lines: string[]) => createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 8);
const FOLDER = "public/du-lieu/nghe/";
const lessons = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ l, parts: LESSON_PARTS[c.slug]?.[l.slug], real: REAL[c.slug]?.[l.slug] })))).filter((x) => x.parts);
const size = (src: string) => statSync(src.replace("/du-lieu/nghe/", FOLDER)).size;

/** Say it again with the tool named when this fails: the text was changed after it was recorded. */
describe.each(lessons.map(({ l, parts, real }) => [l.slug, l, parts, real] as const))("what is heard in %s is what is written", (slug, lesson, parts, real) => {
  const people = parts.hear ?? real;
  const talk = lesson.steps.flatMap((s) => (s.type === "dialogue" ? s.lines.map((x) => x.en) : []));

  it.each([
    ["the conversation (dialogues.py)", (dialogues as Record<string, { said: string }>)[slug], dialogueSound(slug), talk] as const,
    ...(people ? [["the real people (clips.py)", (clips as Record<string, { said: string }>)[slug], clipSound(slug), people.lines.map((x) => x.en)] as const] : []),
  ])("%s", (_, kept, { sound, joins = [] }, lines) => {
    expect(kept.said).toBe(mark(lines));
    expect(sound!.bytes).toBe(size(sound!.src));
    expect(sound!.times).toHaveLength(lines.length);
    for (const [i, [from, to]] of sound!.times.entries()) {
      expect(to - from, `line ${i + 1}`).toBeGreaterThan(0.3);
      if (i > 0) expect(from, `line ${i + 1} after the one before`).toBeGreaterThanOrEqual(sound!.times[i - 1][1] - 0.35);
    }
    for (const j of joins) expect(j > 0 && j < lines.length).toBe(true);
  });

  it("the short things (short.py)", () => {
    const items = [...[...parts.talk.replies, ...(parts.hear ? [parts.hear.message] : [])].map((x) => [x.id, x.audioText]), ...parts.own.ask.map((c, i) => [`ask-${i}`, c.reply])];
    expect((said as Record<string, { said: string }>)[slug].said).toBe(mark(items.map(([, text]) => text)));
    let end = 0;
    for (const [id] of items) {
      const cut = saidCut(slug, id)!;
      expect(cut.bytes).toBe(size(cut.src));
      expect(cut.from, id).toBeGreaterThan(end);
      expect(cut.to, id).toBeGreaterThan(cut.from + 0.5);
      end = cut.to;
    }
  });
});

describe("the recordings", () => {
  it("are all used", () => {
    const used = [dialogues, clips, said, tries].flatMap((all) => Object.values(all as Record<string, { src: string }>).map((r) => r.src.replace("/du-lieu/nghe/", "")));
    expect(readdirSync(FOLDER).sort()).toEqual([...used].sort());
  });
  it("a thing that was not recorded has none", () => {
    expect(saidCut("chao-hoi-va-gioi-thieu", "nothing")).toBeUndefined();
    expect(dialogueSound("on-tap-chuong-1")).toEqual({});
  });
});
