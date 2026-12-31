import type { GlossPiece } from "./practice";

/*
 * Cuts a reading text into pieces, at build time, so that a word the learner does not know can be tapped: those of the
 * text's own glossary and those the course teaches, in the forms they take in a sentence.
 */

/** Forms that no rule gives. */
const IRREGULAR: Record<string, string> = {
  children: "child", people: "person", men: "man", women: "woman", feet: "foot", teeth: "tooth", wives: "wife",
  went: "go", ate: "eat", saw: "see", met: "meet", bought: "buy", took: "take", came: "come", made: "make", had: "have", did: "do", drank: "drink", gave: "give", wrote: "write", slept: "sleep", swam: "swim", left: "leave",
  said: "say", heard: "hear", taught: "teach", found: "find", ran: "run", chose: "choose", sent: "send", shown: "show", seen: "see", eaten: "eat", done: "do",
};

/** The words `form` may be a form of, the likeliest first. A base of two letters is none: "his" is not "hi". */
function basesOf(form: string, verbs: Readonly<Record<string, string>>): string[] {
  const bases = [form.replace(/'s?$/, "")];
  const [word] = bases;
  const irregular = IRREGULAR[word] ?? (Object.hasOwn(verbs, word) ? verbs[word] : undefined);
  if (irregular) bases.push(irregular);
  const strip = (end: RegExp, ...puts: string[]) => {
    if (end.test(word)) for (const put of puts) bases.push(word.replace(end, put));
  };
  strip(/ies$/, "y");
  strip(/es$/, "", "e");
  strip(/s$/, "");
  strip(/ied$/, "y");
  for (const end of [/ing$/, /ed$/]) {
    strip(end, "", "e");
    // swimming, stopped
    if (end.test(word) && /([b-df-hj-np-tv-z])\1$/.test(word.replace(end, ""))) bases.push(word.replace(end, "").slice(0, -1));
  }
  return bases.filter((b, i) => i === 0 || b.length > 2 || irregular === b);
}

/** A text's words that are written the same but are not a form of the word they look like. */
const NOT_A_FORM = new Set(["news", "glasses", "during", "evening", "morning"]);

/** "Do you …?", "Did she …?": here it only helps to ask, and "làm" would mislead. */
const HELPERS = new Set(["do", "did"]);

const plain = (s: string) => s.toLowerCase().replace(/’/g, "'");

/** `verbs`: more forms of irregular verbs and what they are of, for a text no lesson has prepared. */
export function glossText(paragraphs: readonly string[], glossary: readonly { word: string; meaning: string }[], words: readonly { w: string; vi: string }[], verbs: Readonly<Record<string, string>> = {}): GlossPiece[][] {
  const meanings = new Map<string, string>();
  for (const { word, meaning } of glossary) if (!meanings.has(plain(word))) meanings.set(plain(word), meaning);
  const hard = new Set(meanings.keys());
  // a name that looks like words of the course has an empty meaning: nothing to say of it
  const known = (word: string) => (meanings.get(word) ? { vi: meanings.get(word)!, ...(hard.has(word) ? { hard: true as const } : {}) } : {});
  for (const { w, vi } of words) if (!meanings.has(plain(w))) meanings.set(plain(w), vi);
  const longest = Math.max(1, ...[...meanings.keys()].map((k) => k.split(" ").length));

  return paragraphs.map((text) => {
    // words, and what stands between them, kept as it is; an e-mail address is no word
    const parts = text.match(/\S+@\S+[\p{L}\p{N}]|[\p{L}]+(?:['’-][\p{L}]+)*['’]?|[^\p{L}]+/gu) ?? [];
    const isWord = (i: number) => i < parts.length && /^\p{L}/u.test(parts[i]) && !parts[i].includes("@");
    const out: GlossPiece[] = [];
    const add = (piece: GlossPiece) => {
      const last = out.at(-1);
      if (last && !last.vi && !piece.vi) last.t += piece.t;
      else out.push({ ...piece });
    };
    for (let i = 0; i < parts.length; i++) {
      if (!isWord(i)) {
        add({ t: parts[i] });
        continue;
      }
      let taken = false;
      for (let n = longest; n > 1 && !taken; n--) {
        const run = parts.slice(i, i + 2 * n - 1);
        if (run.length < 2 * n - 1 || !run.every((p, k) => (k % 2 ? p === " " : /^\p{L}/u.test(p)))) continue;
        const words = plain(run.join(""));
        if (!meanings.has(words)) continue;
        add({ t: run.join(""), ...known(words) });
        i += run.length - 1;
        taken = true;
      }
      if (taken) continue;
      const form = plain(parts[i]);
      const base = HELPERS.has(form) && !hard.has(form) ? undefined : meanings.has(form) ? form : NOT_A_FORM.has(form) ? undefined : basesOf(form, verbs).find((b) => meanings.has(b));
      if (base === undefined) add({ t: parts[i] });
      else add({ t: parts[i], ...known(base), ...(base === form ? {} : { w: base }) });
    }
    return out;
  });
}
