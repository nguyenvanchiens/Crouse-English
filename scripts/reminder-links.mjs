/*
 * After `next build`: puts the site's address into the daily reminders (out/nhac-hoc/*.ics), so the phone's
 * calendar has a link to tap when it rings. The address is in src/site.json; without one the files are left as
 * they are. Lines end in CRLF and hold at most 75 bytes (RFC 5545): a longer one goes on after a space.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const fold = (line) => {
  const out = [];
  let rest = line;
  while (Buffer.byteLength(rest) > (out.length ? 74 : 75)) {
    let n = Math.min(rest.length, out.length ? 74 : 75);
    while (Buffer.byteLength(rest.slice(0, n)) > (out.length ? 74 : 75)) n--;
    out.push(rest.slice(0, n));
    rest = rest.slice(n);
  }
  return [...out, rest].join("\r\n ");
};

/** The calendar file with a link to today's practice: in its own field, and in the description some apps show alone. */
export function withLink(ics, site) {
  const url = `${site}/luyen`;
  const [head, alarm] = ics.split("BEGIN:VALARM\r\n");
  if (alarm === undefined) throw new Error("no VALARM in the reminder");
  const plain = head.replace(/\r\n /g, "");
  const lines = plain.trimEnd().split("\r\n").map((l) => (l.startsWith("DESCRIPTION:") ? `${l}\\n${url}` : l));
  return `${[...lines, `URL:${url}`].map(fold).join("\r\n")}\r\nBEGIN:VALARM\r\n${alarm}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = JSON.parse(readFileSync(new URL("../src/site.json", import.meta.url), "utf8")).url.trim().replace(/\/+$/, "");
  const dir = path.join(process.argv[2] ?? "out", "nhac-hoc");
  const files = readdirSync(dir).filter((f) => f.endsWith(".ics"));
  if (!site) console.log("reminder-links: src/site.json has no address yet, reminders are left without a link");
  else {
    for (const f of files) writeFileSync(path.join(dir, f), withLink(readFileSync(path.join(dir, f), "utf8"), site));
    console.log(`reminder-links: ${files.length} reminders link to ${site}/luyen`);
  }
}
