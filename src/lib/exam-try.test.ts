import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import heard from "@/content/audio/tries.json";
import { COURSES } from "@/content";
import { scenePicture } from "@/content/pictures";
import { IELTS_PARTS, IELTS_SAID } from "@/content/tries/ielts";
import { TOEIC_LEVELS, TOEIC_PARTS, TOEIC_SAID } from "@/content/tries/toeic";
import { tally } from "./exam-try";

const parts = [...TOEIC_PARTS, ...IELTS_PARTS];
const said = { ...TOEIC_SAID, ...IELTS_SAID };

describe("the questions of TOEIC and IELTS to try", () => {
  it("each can be answered and heard, sees its drawing, and leads to lessons there are", () => {
    const all = parts.flatMap((p) => p.questions);
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    for (const q of all) {
      expect(q.options[q.answer], q.id).toBeTruthy();
      expect(new Set(q.options).size, q.id).toBe(q.options.length);
      if (q.heard) expect(existsSync(`public${(heard as Record<string, { src: string }>)[q.heard].src}`), q.id).toBe(true);
      // what is only heard ends with the options, letter by letter
      if (q.spoken) expect(said[q.heard!].slice(-q.options.length).map(([, t]) => t), q.id).toEqual(q.options.map((o, i) => `${"ABCD"[i]}. ${o}`));
      if (q.picture) expect(scenePicture(q.picture.of), q.id).toBeTruthy();
    }
    for (const { href } of parts.flatMap((p) => p.train)) {
      const [, , course, slug] = href.split("/");
      if (href !== "/nghe") expect(COURSES.find((c) => c.slug === course)?.modules.some((m) => m.lessons.some((l) => l.slug === slug)), href).toBe(true);
    }
  });
  it("counts what is right, and names the parts to train", () => {
    const [a, b] = TOEIC_PARTS;
    expect(tally([a, b], {})).toEqual({ right: 0, answered: 0, all: 4, weak: [] });
    const answers = Object.fromEntries([...a.questions.map((q) => [q.id, q.answer]), [b.questions[0].id, (b.questions[0].answer + 1) % 3]]);
    expect(tally([a, b], answers)).toEqual({ right: 2, answered: 3, all: 4, weak: [b] });
  });
  it("the scores of the levels are those ETS gives", () => {
    expect(TOEIC_LEVELS.map((l) => l.listening + l.reading)).toEqual([120, 225, 550, 785, 945]);
  });
});
