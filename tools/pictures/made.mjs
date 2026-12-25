/*
 * The pictures of words that a computer draws better than an image generator (MADE in words.py): figures, letters,
 * flags, days, clocks. In the colours and the thick lines of the others, on white, for cut.py to cut out.
 *
 *   BASE=http://localhost:3300 node tools/pictures/made.mjs <list.json> <folder>
 *
 * `list.json`: [[name, how], …], as `python tools/pictures/words.py` prints it. BASE is a running copy of the site,
 * for its font. Writes <name>.png, 768 by 768.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { base, launch } from "../browser-check/browser.mjs";

const [list, folder] = process.argv.slice(2);
const NAVY = "#14284b", BLUE = "#4db8f5", SKY = "#cdeaff", YELLOW = "#ffc83d", ORANGE = "#ff8a3d", GREEN = "#4fbf67", PURPLE = "#a889e8", RED = "#e8433f", CREAM = "#fff4dc", GREY = "#e3e8f0";
const W = 22; // the outline
const box = (x, y, w, h, fill, r = 34, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${NAVY}" stroke-width="${W}" ${more}/>`;
const text = (x, y, size, fill, s, line = W) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" stroke="${NAVY}" stroke-width="${2 * line}" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">${s}</text>`;
const tick = (x, y, s, line = 26) => `<path d="M${x - 0.3 * s} ${y} l${0.22 * s} ${0.24 * s} l${0.4 * s} ${-0.46 * s}" fill="none" stroke="#fff" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** A flag of the size w by h at x, y. */
function flag(country, x, y, w, h, line = W) {
  const id = `${country}${Math.round(x)}${Math.round(y)}`;
  const star = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 0.4 * r : r; return `${cx + q * Math.cos(a)},${cy + q * Math.sin(a)}`; }).join(" ");
  const inside = {
    vn: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${RED}"/><polygon points="${star(x + w / 2, y + h / 2, 0.32 * h)}" fill="${YELLOW}"/>`,
    jp: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="${0.3 * h}" fill="${RED}"/>`,
    gb: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#23479a"/>
      <path d="M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}" stroke="#fff" stroke-width="${0.2 * h}"/>
      <path d="M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}" stroke="${RED}" stroke-width="${0.075 * h}"/>
      <path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#fff" stroke-width="${0.32 * h}"/>
      <path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="${RED}" stroke-width="${0.19 * h}"/>`,
  }[country];
  const r = 0.08 * h;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#${id})">${inside}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${NAVY}" stroke-width="${line}"/>`;
}

/** The page of a wall calendar, with what is asked for coloured: a day, a row, all. */
function month(which) {
  const cells = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const on = which === "all" || (which === "row" && r === 1) || (which === "day" && r === 1 && c === 2);
    cells.push(`<rect x="${128 + c * 106}" y="${290 + r * 96}" width="84" height="74" rx="16" fill="${on ? ORANGE : GREY}"/>`);
  }
  return `${box(84, 130, 600, 560, "#fff", 48)}<path d="M84 240 V178 a48 48 0 0 1 48 -48 H636 a48 48 0 0 1 48 48 V240 Z" fill="${RED}" stroke="${NAVY}" stroke-width="${W}" stroke-linejoin="round"/>
    ${[230, 538].map((x) => `<path d="M${x} 82 V178" stroke="${NAVY}" stroke-width="40" stroke-linecap="round"/>`).join("")}${cells.join("")}`;
}

const DRAW = {
  figures: (s) => text(384, 384 + 0.33 * (s.length > 2 ? 400 : 520), s.length > 2 ? 400 : 520, { 0: YELLOW, 1: ORANGE, 2: BLUE, 3: GREEN }[(Number(s) / 3) % 4 | 0], s),
  letters: (s) => [...s].map((l, i) => `<g transform="rotate(${[-6, 4, -4][i]} ${148 + i * 236} 384)">${box(48 + i * 236, 270, 200, 228, [ORANGE, BLUE, GREEN][i])}${text(148 + i * 236, 446, 190, "#fff", l, 11)}</g>`).join(""),
  flag: (c) => `<path d="M112 100 V700" stroke="${NAVY}" stroke-width="44" stroke-linecap="round"/><path d="M112 104 V696" stroke="${YELLOW}" stroke-width="12" stroke-linecap="round"/>${flag(c, 134, 124, 560, 374)}`,
  month,
  // a week of seven days, on how many of them it happens
  often: (n) => Array.from({ length: 7 }, (_, i) => { const x = i < 4 ? 138 + i * 164 : 220 + (i - 4) * 164, y = i < 4 ? 290 : 474; return `<circle cx="${x}" cy="${y}" r="68" fill="${i < n ? GREEN : GREY}" stroke="${NAVY}" stroke-width="18"/>${i < n ? tick(x, y + 4, 100, 20) : ""}`; }).join(""),
  clock: (how) => `<circle cx="384" cy="384" r="296" fill="#fff" stroke="${NAVY}" stroke-width="30"/>
    ${how === "quarter" ? `<path d="M384 384 V122 A262 262 0 0 1 646 384 Z" fill="${ORANGE}"/>` : how === "half" ? `<path d="M384 384 V122 A262 262 0 0 1 384 646 Z" fill="${ORANGE}"/>` : ""}
    ${Array.from({ length: 12 }, (_, i) => `<path d="M384 ${i % 3 ? 134 : 128} V${i % 3 ? 156 : 172}" stroke="${NAVY}" stroke-width="${i % 3 ? 14 : 22}" stroke-linecap="round" transform="rotate(${30 * i} 384 384)"/>`).join("")}
    <path d="M384 384 V${how === "three" ? 196 : 180}" stroke="${NAVY}" stroke-width="26" stroke-linecap="round" transform="rotate(${{ three: 0, quarter: 90, half: 180 }[how]} 384 384)"/>
    <path d="M384 384 V262" stroke="${RED}" stroke-width="32" stroke-linecap="round" transform="rotate(${{ three: 90, quarter: 7.5, half: 15 }[how]} 384 384)"/><circle cx="384" cy="384" r="26" fill="${NAVY}"/>`,
  // the days as the Vietnamese write them
  week: (on) => ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d, i) => { const x = i < 4 ? 40 + i * 176 : 128 + (i - 4) * 176, y = i < 4 ? 206 : 396; return `${box(x, y, 152, 156, on.includes(i) ? ORANGE : "#fff", 30, on.includes(i) ? "" : 'opacity="0.55"')}<text x="${x + 76}" y="${y + 104}" font-size="82" text-anchor="middle" fill="${on.includes(i) ? "#fff" : NAVY}" ${on.includes(i) ? "" : 'opacity="0.55"'}>${d}</text>`; }).join(""),
  // yesterday, today, tomorrow: three leaves of a calendar and an arrow at the one that is meant
  days: (which) => { const at = ["yesterday", "today", "tomorrow"].indexOf(which); return [0, 1, 2].map((i) => { const x = 36 + i * 240; const c = i === at ? ORANGE : GREY; return `${box(x, 330, 216, 250, "#fff", 34)}<path d="M${x} 404 V364 a34 34 0 0 1 34 -34 H${x + 182} a34 34 0 0 1 34 34 V404 Z" fill="${i === 1 ? RED : c === ORANGE ? RED : GREY}" stroke="${NAVY}" stroke-width="${W}" stroke-linejoin="round"/>${i === at ? `<circle cx="${x + 108}" cy="492" r="46" fill="${ORANGE}"/>` : i === 1 ? `<circle cx="${x + 108}" cy="492" r="26" fill="${NAVY}"/>` : `<circle cx="${x + 108}" cy="492" r="26" fill="${GREY}"/>`}`; }).join("") + `<path d="M${144 + at * 240} 288 l-64 -88 h36 v-72 h56 v72 h36 Z" fill="${YELLOW}" stroke="${NAVY}" stroke-width="${W}" stroke-linejoin="round"/>`; },
  bubbles: (cs) => cs.map((c, i) => { const [x, y, left] = [[40, 60, 1], [388, 190, 0], [100, 430, 1]][i]; return `<path d="M${x + (left ? 70 : 220)} ${y + 200} l${left ? -20 : 20} 84 l${left ? 90 : -90} -76 Z" fill="#fff" stroke="${NAVY}" stroke-width="${W}" stroke-linejoin="round"/>${box(x, y, 320, 216, "#fff", 48)}${flag(c, x + 62, y + 44, 196, 128, 12)}`; }).join(""),
};

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 768, height: 768 } });
await page.goto(`${base}/offline`);
// the heavy cut of the site's font for headings, whatever the page itself uses of it
const loaded = await page.evaluate(async () => {
  document.documentElement.style.cssText = document.body.style.cssText = "margin:0;background:#fff";
  const font = `800 100px ${getComputedStyle(document.documentElement).getPropertyValue("--font-baloo") || getComputedStyle(document.body).getPropertyValue("--font-baloo")}`;
  window.__font = font;
  return (await document.fonts.load(font, "0123")).length;
});
if (!loaded) throw new Error("the site's font was not found");
mkdirSync(folder, { recursive: true });
const jobs = JSON.parse(readFileSync(list, "utf8"));
for (const [name, how] of jobs) {
  const [[kind, what]] = Object.entries(how);
  const svg = `<svg width="768" height="768" viewBox="0 0 768 768" style="position:fixed;inset:0;z-index:99999;background:#fff">${DRAW[kind](what)}</svg>`;
  await page.evaluate((s) => {
    document.body.innerHTML = s;
    document.querySelector("svg").style.font = window.__font;
  }, svg);
  await page.screenshot({ path: join(folder, `${name}.png`), animations: "disabled" });
}
await browser.close();
console.log(jobs.length, "drawn");
