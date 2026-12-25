import { describe, expect, it } from "vitest";
import { hasVietnameseMarks } from "./vietnamese-keys";

describe("an English answer typed on a Vietnamese keyboard", () => {
  it("is told by its marks: too becomes tô, is becomes í, door becomes đoor", () => {
    for (const typed of ["tô", "í", "đoor", "Sêe", "I lìve here", "grêen", "ă", "ư"]) expect(hasVietnameseMarks(typed), typed).toBe(true);
    // the marks may come apart from their letters
    expect(hasVietnameseMarks("tô".normalize("NFD"))).toBe(true);
  });

  it("and plain English is not taken for it", () => {
    for (const typed of ["too", "It's a door.", "I’m from Hue", "", "0912 334 567", "don't – really?"]) expect(hasVietnameseMarks(typed), typed).toBe(false);
  });
});
