/*
 * Changes questions in the content files by their id: new options, more accepted answers, another prompt or
 * explanation, a second right order, and the sentence shown with its meaning. Only the text of what changes is
 * written; every other letter of the file stays.
 *
 *   node tools/content-edits/apply.mjs <list.json> [--write]
 *
 * The list: [{ id, file?, options?, answer?, prompt?, answers?, addAnswers?, explain?, also?, meaning?: { en, vi },
 * now?: { options?, answers? } }]. `prompt` is what the question asks: of a listening one its question, of a wrong
 * sentence the sentence, of an ordering one the sentence in its right order. The place of the right option never
 * changes: an answer that is not the one in the file is refused. Without --write nothing is changed, only checked.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";

const [listFile, ...flags] = process.argv.slice(2);
const write = flags.includes("--write");
const list = JSON.parse(readFileSync(listFile, "utf8"));

/** Where each builder of src/content/builders.ts takes what. */
const PLACES = {
  mc: { prompt: 1, options: 2, answer: 3, explain: 4 },
  listen: { options: 2, answer: 3, explain: 4 },
  listenQ: { prompt: 1, options: 3, answer: 4, explain: 5 },
  reply: { options: 2, answer: 3, explain: 4 },
  fill: { prompt: 1, answers: 2, explain: 3 },
  correct: { prompt: 1, answers: 2, explain: 3 },
  reorder: { prompt: 1, explain: 2, also: 3 },
};
/** The same in a question written as an object. */
const FIELDS = { prompt: ["question", "prompt", "wrong"], options: ["options"], answer: ["answer"], answers: ["answers"], explain: ["explain"], also: ["also"] };

const filesIn = (folder) => readdirSync(folder, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(join(folder, e.name)) : e.name.endsWith(".ts") && !e.name.endsWith(".test.ts") ? [join(folder, e.name)] : []));

const isText = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);
const nameOf = (p) => (ts.isIdentifier(p.name) || isText(p.name) ? p.name.text : null);

/** Every question of a file by its id, and the entries of a table of meanings. */
function questionsOf(source) {
  const found = new Map();
  const meanings = new Map();
  const visit = (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && PLACES[n.expression.text] && n.arguments[0] && isText(n.arguments[0])) {
      const at = PLACES[n.expression.text];
      found.set(n.arguments[0].text, { call: n, get: (what) => (at[what] === undefined ? undefined : n.arguments[at[what]]), at });
    } else if (ts.isObjectLiteralExpression(n)) {
      const props = n.properties.filter(ts.isPropertyAssignment);
      const id = props.find((p) => nameOf(p) === "id")?.initializer;
      if (id && isText(id)) found.set(id.text, { object: n, get: (what) => FIELDS[what].map((f) => props.find((p) => nameOf(p) === f)?.initializer).find(Boolean) });
    } else if (ts.isPropertyAssignment(n) && ts.isStringLiteral(n.name) && ts.isArrayLiteralExpression(n.initializer) && n.initializer.elements.length === 2 && n.initializer.elements.every(isText)) {
      meanings.set(n.name.text, n.initializer);
    }
    ts.forEachChild(n, visit);
  };
  visit(source);
  return { found, meanings };
}

const quoted = (s) => JSON.stringify(s);
/** A list of texts, on lines of their own where it was. */
function listed(items, old, text) {
  const was = old ? text.slice(old.getStart(), old.end) : "";
  if (!was.includes("\n")) return `[${items.map(quoted).join(", ")}]`;
  const eol = was.includes("\r\n") ? "\r\n" : "\n";
  const [, inner = "  "] = /\n([ \t]*)\S/.exec(was) ?? [];
  const [, outer = ""] = /\n([ \t]*)\]$/.exec(was) ?? [];
  return `[${eol}${items.map((x) => `${inner}${quoted(x)},`).join(eol)}${eol}${outer}]`;
}
const textsOf = (node) => (node === undefined ? [] : ts.isArrayLiteralExpression(node) ? node.elements.map((e) => (isText(e) ? e.text : null)) : isText(node) ? [node.text] : []);

const files = filesIn(resolve("src/content")).map((path) => {
  const text = readFileSync(path, "utf8");
  return { path, text, ...questionsOf(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)), edits: [] };
});

const problems = [];
let changed = 0;
for (const x of list) {
  const where = files.filter((f) => f.found.has(x.id));
  const wrong = (why) => problems.push(`${x.id}: ${why}`);
  if (where.length !== 1) {
    wrong(where.length ? `in ${where.length} files` : "not found");
    continue;
  }
  const [f] = where;
  const q = f.found.get(x.id);
  const put = (node, now) => f.edits.push({ from: node.getStart(), to: node.end, now, id: x.id });
  /** An argument or a field that is not there yet goes after the last one. */
  const add = (what, now) => {
    if (q.call) {
      if (q.at[what] === undefined || q.call.arguments.length > q.at[what]) return wrong(`no place for ${what}`);
      const last = q.call.arguments.at(-1);
      const gap = Array.from({ length: q.at[what] - q.call.arguments.length }, () => ", undefined").join("");
      return f.edits.push({ from: last.end, to: last.end, now: `${gap}, ${now}`, id: x.id });
    }
    const last = q.object.properties.at(-1);
    f.edits.push({ from: last.end, to: last.end, now: `, ${what}: ${now}`, id: x.id });
  };
  if (x.now?.options && JSON.stringify(textsOf(q.get("options"))) !== JSON.stringify(x.now.options)) wrong(`its options are not those of the list: ${JSON.stringify(textsOf(q.get("options")))}`);
  if (x.now?.answers && JSON.stringify(textsOf(q.get("answers"))) !== JSON.stringify(x.now.answers)) wrong(`its answers are not those of the list: ${JSON.stringify(textsOf(q.get("answers")))}`);
  if (x.answer !== undefined && Number(q.get("answer")?.getText()) !== x.answer) wrong(`the right option is ${q.get("answer")?.getText()}, not ${x.answer}`);
  if (x.options) {
    const old = q.get("options");
    if (textsOf(old).length !== x.options.length || new Set(x.options).size !== x.options.length) wrong("another number of options, or two alike");
    else put(old, listed(x.options, old, f.text));
  }
  if (x.answers || x.addAnswers) {
    const old = q.get("answers");
    const now = x.answers ?? [...textsOf(old), ...x.addAnswers.filter((a) => !textsOf(old).includes(a))];
    if (!old || now.length === 0) wrong("no answers to change");
    else if (JSON.stringify(now) !== JSON.stringify(textsOf(old))) put(old, listed(now, old, f.text));
    else wrong("its answers are there already");
  }
  if (x.prompt) {
    if (q.get("prompt")) put(q.get("prompt"), quoted(x.prompt));
    else wrong("no prompt to change");
  }
  if (x.explain) {
    if (q.get("explain")) put(q.get("explain"), quoted(x.explain));
    else add("explain", quoted(x.explain));
  }
  if (x.also) {
    const key = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, "").split(" ").sort().join(" ");
    const sentence = textsOf(q.get("prompt"))[0] ?? "";
    const now = `[${x.also.map(quoted).join(", ")}]`;
    if (x.also.some((s) => key(s) !== key(sentence))) wrong("a second order does not use the same words");
    else if (q.get("also")) put(q.get("also"), now);
    else add("also", now);
  }
  if (x.meaning) {
    const table = files.filter((g) => g.meanings.has(x.id));
    if (table.length !== 1) wrong(`its meaning is in ${table.length} tables`);
    else {
      const old = table[0].meanings.get(x.id);
      table[0].edits.push({ from: old.getStart(), to: old.end, now: listed([x.meaning.en, x.meaning.vi], old, table[0].text), id: x.id });
    }
  }
  changed++;
}

for (const f of files) {
  f.edits.sort((a, b) => a.from - b.from);
  f.edits.forEach((e, i) => i && e.from < f.edits[i - 1].to && problems.push(`${e.id}: two changes of one place`));
}
const touched = files.filter((f) => f.edits.length);
console.log(`${changed} of ${list.length} questions, ${touched.reduce((n, f) => n + f.edits.length, 0)} changes in ${touched.length} files`);
for (const p of problems) console.log(`  ${p}`);
if (problems.length) process.exitCode = 1;
else if (write) {
  for (const f of touched) {
    let text = f.text;
    for (const e of [...f.edits].reverse()) text = text.slice(0, e.from) + e.now + text.slice(e.to);
    writeFileSync(f.path, text);
  }
  console.log("written");
}
