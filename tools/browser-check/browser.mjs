/*
 * The Chromium that `npx` keeps for Playwright, for the scripts here that open a browser of their own (walk.mjs,
 * shot.mjs). Nothing of it is a dependency of the site: `npx playwright install chromium` once brings it.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const local = process.env.LOCALAPPDATA ?? join(homedir(), ".cache");
const kept = [join(local, "npm-cache/_npx"), join(homedir(), ".npm/_npx")].filter((d) => existsSync(d));
const core = kept.flatMap((d) => readdirSync(d).map((n) => join(d, n, "node_modules/playwright-core/package.json"))).find((f) => existsSync(f));
if (!core) throw new Error("no Playwright here: run `npx playwright --version` once");
const { chromium } = createRequire(core)("playwright-core");

/** the browser this Playwright asks for, else the newest one there is */
const browserFile = () => {
  if (existsSync(chromium.executablePath())) return chromium.executablePath();
  const all = join(local, "ms-playwright");
  const newest = readdirSync(all).filter((n) => /^chromium-\d+$/.test(n)).sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
  return newest.flatMap((n) => ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-linux/chrome"].map((f) => join(all, n, f))).find((f) => existsSync(f));
};

/** A browser without a window, in which sound plays only after a tap, as on a phone. */
export const launch = () => chromium.launch({ args: ["--autoplay-policy=user-gesture-required", "--mute-audio"], executablePath: browserFile(), headless: true });

/** The server to look at: the one of `npm run dev` unless BASE names another of this computer. */
export const { BASE: base = "http://localhost:3000" } = process.env;
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw new Error(`${base} is not a server of this computer`);

const file = join(dirname(fileURLToPath(import.meta.url)), ".out/learners.json");
/** An address of the site as it was typed, with its first "/" or without: Git Bash on Windows turns "/luyen" into a folder of its own. */
export const address = (typed) => typed.replace(/^[A-Za-z]:.*?\/Git(?=\/)/, "").replace(/^\/*/, "/");

/** The learners of learners.ts, as make.mjs wrote them; `""` has nothing saved. */
export const learners = { "": { saved: null, parts: null }, ...(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}) };
/** The one asked for by its name. */
export function known(name) {
  if (!(name in learners)) throw new Error(existsSync(file) ? `no learner "${name}": ${Object.keys(learners).join(", ")}` : "run `node tools/browser-check/make.mjs` first");
  return name;
}
