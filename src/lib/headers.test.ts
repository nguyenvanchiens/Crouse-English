import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

/* A rule of public/_headers also covers the 404 of a file that is not there yet while a new version goes out: what it
   lets a browser keep for a year, a learner is without for a year. */
it("no answer of the site is kept without asking again", () => {
  const rules = readFileSync("public/_headers", "utf8")
    .split(/\r?\n/)
    .filter((line) => /^\s+Cache-Control:/i.test(line));
  expect(rules.length).toBeGreaterThan(0);
  expect(rules.filter((line) => !/no-cache|no-store|max-age=0/.test(line))).toEqual([]);
});
