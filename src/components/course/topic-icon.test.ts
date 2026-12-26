import { expect, it } from "vitest";
import { COURSES } from "@/content";
import { TOPIC_ICONS } from "./topic-icon";

it("every topic of the word banks has a picture, no two topics of a level the same, and no picture is left over", () => {
  const banks = COURSES.map((c) => (c.wordBank ?? []).map((t) => t.id)).filter((ids) => ids.length > 0);
  expect(banks).toHaveLength(5);
  for (const ids of banks) {
    expect(ids.filter((id) => !(id in TOPIC_ICONS))).toEqual([]);
    expect(new Set(ids.map((id) => TOPIC_ICONS[id])).size, ids.join(" ")).toBe(ids.length);
  }
  expect(Object.keys(TOPIC_ICONS).filter((id) => !banks.flat().includes(id))).toEqual([]);
});
