/*
 * Whether the games are given the very same words, sentences and units as at an earlier commit: all five levels, byte
 * by byte. For work on the lessons, which must not change what the games and the farm draw from. The farm takes the
 * words alone; every text that is not the same is printed, and the script fails.
 *
 *   node tools/game-data/same.mjs [commit]        HEAD unless given
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build, stop } from "esbuild";

const commit = process.argv[2] ?? "HEAD";
const folder = mkdtempSync(join(tmpdir(), "game-data-"));
const old = join(folder, "old");

/** Everything the games load of a copy of the site, by level. */
async function dataOf(site, name) {
  const entry = join(site, "src/lib/game-data.ts");
  const outfile = join(folder, `${name}.mjs`);
  await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile, alias: { "@": join(site, "src") }, nodePaths: [resolve("node_modules")], logLevel: "warning" });
  const { GAME_LEVELS, loadGameData, loadPath, loadUnit } = await import(pathToFileURL(outfile).href);
  const all = {};
  for (const level of GAME_LEVELS) {
    const path = await loadPath(level);
    const { words, ...rest } = await loadGameData(level);
    all[level] = { words, rest, path, units: await Promise.all(path.units.map((u) => loadUnit(level, u.slug))) };
  }
  return all;
}

/** Where two values are not the same, and what stands there. */
function differences(a, b, at = "") {
  if (typeof a === "object" && typeof b === "object" && a && b) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => differences(a[k], b[k], `${at}.${k}`));
  return a === b ? [] : [`${at.slice(1)}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`];
}

try {
  const tar = join(folder, "old.tar");
  execFileSync("git", ["archive", "--format=tar", "-o", tar, commit, "src"]);
  mkdirSync(old);
  execFileSync("tar", ["-xf", "old.tar", "-C", "old"], { cwd: folder });
  const [before, after] = [await dataOf(old, "before"), await dataOf(resolve("."), "after")];
  await stop();
  const print = (x) => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
  let changed = 0;
  for (const level of Object.keys(before)) {
    const [a, b] = [before[level], after[level]];
    const found = differences(a, b);
    // the order of the keys counts too
    if (found.length > 0 || print(a) !== print(b)) changed++;
    console.log(`${level}: ${print(a) === print(b) ? "the same" : `CHANGED in ${found.length} places`}; the farm's ${a.words.length} words ${print(a.words) === print(b.words) ? "the same" : "CHANGED"} (${print(a.words)})`);
    for (const x of found) console.log(`    ${x}`);
  }
  process.exitCode = changed === 0 ? 0 : 1;
} finally {
  rmSync(folder, { recursive: true, force: true });
}
