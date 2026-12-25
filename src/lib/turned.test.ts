import { describe, expect, it } from "vitest";
import { mc, reorder, statement } from "@/content/builders";
import { COURSES } from "@/content";
import { seeded } from "./practice";
import { turned } from "./turned";

describe("a question with its options turned round", () => {
  const x = mc("t-1", "Tôi là ___.", ["a", "b", "c", "d"], 1, "vì b");

  it("keeps its options and its right one, wherever that stands now", () => {
    const places = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      const y = turned(x, seeded(seed));
      expect([...y.options].sort()).toEqual(["a", "b", "c", "d"]);
      expect(y.options[y.answer]).toBe("b");
      expect({ ...y, options: x.options, answer: x.answer }).toEqual(x);
      places.add(y.answer);
    }
    expect(places.size).toBe(4);
    expect(x.options).toEqual(["a", "b", "c", "d"]);
  });

  it("leaves true, false and not said in the order of the exam, and a question without options as it is", () => {
    const s = statement("t-2", "He is late.", "Anh ấy muộn.", "False", "");
    const order = reorder("t-3", "I am here.");
    for (let seed = 1; seed <= 10; seed++) {
      expect(turned(s, seeded(seed))).toBe(s);
      expect(turned(order, seeded(seed))).toBe(order);
    }
  });

  it("turns every question of the courses but those three", () => {
    const all = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => l.steps.flatMap((s) => (s.type === "exercise" ? s.items : (s.type === "reading" || s.type === "dialogue") && s.questions ? s.questions : [])))));
    const kept = all.filter((q) => "options" in q && Array.from({ length: 12 }, (_, i) => turned(q, seeded(i + 1))).every((y) => y === q));
    expect(kept.every((q) => "options" in q && q.options.includes("They don't say"))).toBe(true);
  });
});
