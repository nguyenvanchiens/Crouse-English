/**
 * The Monster Wood's record on the device (ce:battle:v1), as the farm sees it: the gear (shared by the wood and the
 * hunt in the lands beyond the farm) and the Monster Book's counts. Only these two are read or changed here; the
 * rest of the record is left as it is.
 */
import type { MonsterId } from "@/content/battle";
import { parseKit, type Kit } from "./battle-gear";
import { parseBook, type Book } from "./bestiary";

const KEY = "ce:battle:v1";

function readRaw(): Record<string, unknown> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
function writeRaw(v: Record<string, unknown>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    // a full or blocked storage: the change still shows for now
  }
}

/** the gear, as the wood keeps it (an older record kept its weapons at its top) */
export function readKit(): Kit {
  const v = readRaw();
  return parseKit(v.kit ?? v);
}
export function saveKit(kit: Kit) {
  writeRaw({ ...readRaw(), kit });
}
export function readBook(): Book {
  return parseBook(readRaw().book);
}
/** a monster beaten out in the lands counts in the Monster Book, as one beaten in the wood */
export function countKill(kind: MonsterId) {
  const v = readRaw();
  const book = parseBook(v.book);
  book[kind] = (book[kind] ?? 0) + 1;
  writeRaw({ ...v, book, kills: Math.max(0, Number(v.kills) || 0) + 1 });
}
