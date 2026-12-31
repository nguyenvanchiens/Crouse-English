import { CAPITALS, COUNTED, JOBS, ONLY_PAST, ONLY_S, ONLY_VERBS, PASTS, SHORT, SPELLING, UNCOUNTED, VERB_OF, VERBS } from "./slip-words";

/*
 * The mistakes Vietnamese learners make most, found in what they wrote themselves: on their own device, at once, each with
 * the right way and the reason. Every rule speaks only where it is sure. A mistake missed is kinder than right English
 * called wrong, so a text without remarks is not said to be right (slips.test.ts holds both: how many of the course's own
 * wrong sentences are caught, and that none of its right ones is).
 */

export interface Slip {
  /** where it stands in cleanText(text) */
  from: number;
  to: number;
  was: string;
  /** as it should be; null where that depends on what was meant */
  better: string | null;
  /** in Vietnamese; may contain **bold** */
  why: string;
  rule: string;
}

/** The text the places of a slip are counted in: a letter with its mark is one letter. */
export const cleanText = (text: string): string => text.normalize("NFC");

/** As the rules read it, letter for letter: small, without marks, with straight apostrophes. */
const plain = (text: string): string =>
  text.replace(/[A-Z‘’`\u00c0-\u1ef9]/g, (c) => (c === "‘" || c === "’" || c === "`" ? "'" : c === "đ" || c === "Đ" ? "d" : (c.normalize("NFD")[0] ?? c).toLowerCase().charAt(0)));

interface Sentence {
  from: number;
  /** as written, and as the rules read it */
  text: string;
  low: string;
  question: boolean;
}

/** Where a sentence ends: not after "Mr." or in "7 a.m. and". */
function sentencesIn(text: string): Sentence[] {
  const low = plain(text);
  const out: Sentence[] = [];
  const add = (from: number, to: number) => {
    const lead = /^[\s"“(–-]*/.exec(text.slice(from, to))![0].length;
    if (from + lead < to) out.push({ from: from + lead, text: text.slice(from + lead, to).trimEnd(), low: low.slice(from + lead, to).trimEnd(), question: /\?["”)]*\s*$/.test(low.slice(from, to)) });
  };
  let from = 0;
  for (const m of low.matchAll(/([.!?]+["”)]*)(?=\s|$)|\n+/g)) {
    const end = m.index + m[0].length;
    if (/\b(?:mr|mrs|ms|dr|st|no)\.$/.test(low.slice(from, end))) continue;
    if (/["”)]$/.test(m[0]) && /^\s+[^\sA-Z"“(\d]/.test(text.slice(end))) continue;
    if (/\b(?:[ap]\.m|e\.g|i\.e|etc)\.$/.test(low.slice(from, end)) && /^\s+[a-z\d]/.test(text.slice(end))) continue;
    add(from, end);
    from = end;
  }
  add(from, text.length);
  return out;
}

type Groups = Record<string, string | undefined>;
type Found = { better: string | null; why: string } | null;
interface Rule {
  id: string;
  /** group 1: what stands before; group 2: what is wrong */
  re: RegExp;
  look: (g: Groups, s: Sentence, was: string) => Found;
}

const any = (words: Iterable<string>) => [...new Set(words)].sort((a, b) => b.length - a.length).join("|");
const verbs = [...VERBS.values()];
const V = any(VERBS.keys());
const OV = any(ONLY_VERBS);
const S = any(verbs.map((v) => v.s));
const OS = any(ONLY_S);
const P = any(PASTS);
const OP = any(ONLY_PAST);
const G = any(verbs.map((v) => v.ing));
const PP = any(verbs.map((v) => v.pp));
const JOB = any(JOBS);
const ONE = any(COUNTED.keys());
const MANY = any(COUNTED.values());
const OLD = any(SHORT.keys());
const ER = any([...SHORT.values()].map(([er]) => er));

const FAMILY = "mother|father|brother|sister|son|daughter|wife|husband|friend|boss|teacher|grandmother|grandfather|aunt|uncle|cousin|mum|dad";
const MY = "my|your|his|her|our|their";
const ADV = "(?:(?:always|usually|often|sometimes|never|also|really|still|just|only|normally|rarely) )?";
const NUMBER = "two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|a hundred|[2-9]|[1-9]\\d+";
/** Nothing that the word before could belong to follows. */
const END = "(?=\\s*(?:$|[.,;:!?)\"”]|(?:and|but|or|because|so|when|if|in|on|at|for|with|from|to|every|now|today|tomorrow|yesterday|last|next|is|are|was|were|do|does|did|can|will|must|should|has|have|who|which|that|very|here|there|before|after|while)\\b))";
/** Where a clause begins. */
const CLAUSE = "(?:^|[,;:] |\\b(?:but|because|so|when|if|where|while|before|after|although|think|know|and then) )";

const rule = (id: string, before: string, wrong: string, after: string, look: Rule["look"]): Rule => ({ id, re: new RegExp(`(${before})(${wrong})${after}`, "g"), look });
const to = (better: string | null, why: string): Found => ({ better, why });
/** What always becomes the same. */
const pairs = (id: string, why: string, list: Record<string, string>, after = "(?![\\w'-])"): Rule => rule(id, "\\b", any(Object.keys(list)), after, (_, __, was) => to(list[was] ?? null, why));

const verb = (form: string) => VERB_OF.get(form)!;
const base = (form: string) => (VERBS.has(form) ? form : verb(form).base);
/** "demand that she go", "it is vital that he be": right, and taught in C1. */
const asked = /\b(?:suggest|recommend|insist|demand|propos|request|requir|essential|vital|important|necessary|crucial|imperative|advis|ask|urge|rather|wish)/;
const cleft = /\b(?:do|does|did|done)\b.*\b(?:is|was)\b/;
const pastWords = new RegExp(`\\b(?:${any(verbs.filter((v) => v.past !== v.base).map((v) => v.past))}|was|were|did|didn't|wasn't|weren't|used|would|could|\\w{3,}ed)\\b`);
const longAgo = `(?:yesterday(?! s|')|last (?:night|week|weekend|month|year|summer|winter|spring|autumn|sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?!')|(?:${NUMBER}|a|an|a few|many) (?:minute|hour|day|week|month|year)s? ago)`;

const S_WHY = "Chủ ngữ là he, she, it hoặc một người, một vật: động từ ở hiện tại đơn thêm **-s, -es**.";
const BASE_WHY = "Sau do, does, did và các động từ như can, will, must, should là **động từ nguyên mẫu**, không chia, không có to.";
const ING_WHY = "Sau động từ này, động từ kế tiếp ở dạng **-ing**.";
const MANY_WHY = "Từ hai trở lên thì danh từ ở **số nhiều**.";
const UNCOUNTED_WHY = "Danh từ này **không đếm được**: không thêm -s, không đi với a, an.";

const NOT_COUNTED = "information|advice|homework|housework|furniture|luggage|equipment|money|knowledge|traffic|bread|rice|research|news|weather|music|work";

/** Said of people as they are or feel: after a subject they need am, is, are. None is a verb or a noun as well. */
const ADJ = "tired|happy|sad|angry|hungry|thirsty|busy|beautiful|handsome|friendly|afraid|scared|worried|nervous|excited|sleepy|sick|ill|lazy|kind|tall|proud|lucky|surprised|famous|careful|healthy|shy|late|sorry|sure|ready";
const NO_BE_WHY = "Tính từ không đứng một mình sau chủ ngữ: cần **am, is, are** (quá khứ: was, were).";
const beOf = (who: string) => (who === "i" ? "am" : who === "he" || who === "she" ? "is" : "are");
/** Phrases that need one more little word. */
const LEFT_OUT = { "on other hand": "on the other hand", "in middle of": "in the middle of", "in end of": "at the end of", "at end of": "at the end of", "in front the": "in front of the", "in centre of": "in the centre of", "in center of": "in the centre of", "take care my": "take care of my", "take care your": "take care of your", "took care me": "took care of me", "take care me": "take care of me", "deal this": "deal with this", "deal these": "deal with these", "according the": "according to the", "according your": "according to your", "according my": "according to my" };

const RULES: Rule[] = [
  // ---- spelling, capitals ----
  rule("spelling", "\\b", any(Object.keys(SPELLING)), "\\b(?!')", (_, __, was) => to(SPELLING[was], "Sai chính tả.")),
  rule("uncounted-s", "\\b", any(Object.keys(UNCOUNTED)), "\\b(?!')", (_, __, was) => to(UNCOUNTED[was], /^(?:child|m|w|foot|tooth|people|sheep)/.test(was) ? "Danh từ này có số nhiều riêng, không thêm -s như các từ khác." : UNCOUNTED_WHY)),

  // ---- to be, and a verb after it ----
  rule("be-verb", "(?:^|\\b(?:i|you|we|they|he|she|it|who|(?:" + MY + ") (?:" + FAMILY + ")s?) |')", `(?<be>am|is|are|was|were|m|re)(?<not> not|n't)? (?<adv>(?:always|usually|often|sometimes|also|really|still|just|very) )?(?<v>${OV}|work|live|look|like|need|love|use|play|cook|watch)`, "(?![\\w'-])", ({ be, not, adv = "", v }, s, was) => {
    if (cleft.test(s.low) || /\b(?:to|let|make)$/.test(s.low.slice(0, Math.max(0, s.low.indexOf(was) - 1)))) return null;
    if (/^(?:look|like|love|play|need|use|work|cook|watch)$/.test(v!) && !/^(?:look|work|cook|watch|play|need)$/.test(v!)) return null;
    if (v === "agree" || v === "disagree") return to(null, `**${v}** là động từ, không đi với am, is, are: I ${not ? "don't " : ""}${v}.`);
    const past = be === "was" || be === "were";
    return to(null, `Hai động từ đứng liền nhau. Nói việc thường làm hoặc đã xong thì bỏ **${be === "m" ? "am" : be === "re" ? "are" : be}**: ${adv}${past ? verb(v!).past : v}. Nói việc đang làm thì thêm -ing: ${be === "m" ? "am" : be === "re" ? "are" : be} ${verb(v!).ing}.`);
  }),
  rule("no-be-ing", `${CLAUSE}`, `(?<who>i|you|we|they|he|she|it|(?:${MY}) (?:${FAMILY})) (?<v>${G})`, "(?![\\w'-])", ({ who, v }, s) => {
    if (s.low.indexOf(`${who} ${v}`) > 0 && /\b(?:before|after|while|when|if|that)\s*$/.test(s.low.slice(0, s.low.indexOf(`${who} ${v}`)))) return null;
    const be = who === "i" ? "am" : /^(?:you|we|they)$/.test(who!) ? "are" : "is";
    return to(`${who} ${be} ${v}`, "Thì tiếp diễn cần đủ hai phần: **am, is, are** và động từ thêm -ing.");
  }),
  rule("be-person", CLAUSE, `i (?<be>is|are|were)`, "\\b(?! (?:to|not|you)\\b)", ({ be }, s) => (be === "were" && /\b(?:if|as though|wish|only|suppose|imagine)\b/.test(s.low) ? null : to(be === "were" ? "i was" : "i am", "I đi với **am**, quá khứ là **was**."))),
  rule("be-person", CLAUSE, `(?<who>you|we|they) (?<be>is|was)`, "\\b", ({ who, be }) => to(`${who} ${be === "is" ? "are" : "were"}`, "You, we, they đi với **are**, quá khứ là **were**.")),
  rule("be-person", CLAUSE, `(?<who>he|she|it) are`, "\\b", ({ who }) => to(`${who} is`, "He, she, it đi với **is**.")),
  rule("be-this", "^", "(?<one>these|those) (?<be>is|was)", "\\b", ({ one, be }) => to(`${one} ${be === "is" ? "are" : "were"}`, "These, those chỉ nhiều thứ, nên đi với **are**, were.")),
  rule("people-is", "^(?:(?:many|most|some|the|these|those|vietnamese|young|old) )?", `people (?<v>is|was|has|does|doesn't|${OS})`, "\\b", ({ v }) => to(`people ${v === "is" ? "are" : v === "was" ? "were" : v === "doesn't" ? "don't" : base(v!)}`, "People là **số nhiều** (nhiều người): people are, people have, people like.")),
  rule("everyone-are", CLAUSE, `(?<who>everyone|everybody|someone|somebody|nobody|no one) (?<v>are|were|have|don't|${OV}|like|love|need)`, "(?![\\w'-])", ({ who, v }, s) => (asked.test(s.low) ? null : to(`${who} ${v === "are" ? "is" : v === "were" ? "was" : v === "don't" ? "doesn't" : verb(v!).s}`, "Everyone, someone, nobody tính là **một** người: động từ chia như với he, she."))),
  rule("there-many", "", `there (?<be>is|was|'s) (?<n>(?:${NUMBER}|many|several|a few|a lot of|lots of|some) (?:\\w+ )?(?:${MANY}))`, "\\b", ({ be, n }) => to(`there ${be === "was" ? "were" : "are"} ${n}`, "Sau there, **are** (were) đi với số nhiều, is (was) đi với một thứ.")),
  rule("there-have", "\\b", `there (?<v>have|has|had) (?<n>a|an|no|any|some|many|a lot|lots|${NUMBER})`, "\\b", ({ v, n }) => to(`there ${v === "had" ? "was" : "is"}/${v === "had" ? "were" : "are"} ${n}`, "“Có” ở một nơi là **there is** (một thứ), **there are** (nhiều thứ), không dùng have.")),
  rule("in-have", CLAUSE, `(?<place>(?:in|near|at) (?:my|the|our|this) (?:\\w+ )?(?:room|house|flat|city|town|village|country|school|class|family|company|office|kitchen|bedroom|hometown|street|area)),? (?<v>have|has) (?<n>a|an|some|many|a lot of|${NUMBER})`, "\\b", ({ place, n }) => to(`there ${/^an?$/.test(n!) ? "is" : "are"} ${n} … ${place}`, "“Trong phòng có…” là **There is, There are** … in my room. Have cần một người có: I have a table.")),

  // ---- the right form for the person ----
  rule("third-s", `(?:^|[,;:] |\\b(?:but|because|so|when|if|although|and then) )(?:every \\w+ |usually |now |today |then )?`, `(?<who>he|she|it|(?:${MY}) (?:${FAMILY})) (?<adv>${ADV})(?<v>${V})`, "(?![\\w'-])", ({ who, adv = "", v }, s, was) => {
    const at = s.low.indexOf(was);
    if (SAME_PAST.has(v!) || asked.test(s.low) || /\b(?:does|did|can|will|could|should|would|must|may|might|let|make|makes|made|help|helped|see|saw|hear|heard|watch|and)\s*$/.test(s.low.slice(0, at)) || (s.question && at === 0)) return null;
    return to(`${who} ${adv}${verb(v!).s}`, S_WHY);
  }),
  rule("third-s", "", `(?<who>he|she|it|(?:${MY}) (?:${FAMILY})) (?<v>don't|do not)`, "\\b", ({ who }, s) => (asked.test(s.low) ? null : to(`${who} doesn't`, "He, she, it đi với **doesn't**."))),
  rule("no-s", CLAUSE, `(?<who>i|you|we|they) (?<adv>${ADV})(?<v>${S}|doesn't)`, "(?![\\w'-])", ({ who, adv = "", v }, s, was) => (/\b(?:of|than|like|who|which|that)\s*$/.test(s.low.slice(0, s.low.indexOf(was))) ? null : to(`${who} ${adv}${v === "doesn't" ? "don't" : base(v!)}`, "I, you, we, they đi với động từ **không thêm -s**."))),

  // ---- after do, can, will… ----
  rule("modal-to", "(?<b>[a-z']+ |^)", `(?<m>can|can't|cannot|could|couldn't|must|mustn't|should|shouldn't|might|will|won't|would|wouldn't|had better|'d better|would rather|'d rather) to (?<v>${V}|be)`, "(?![\\w'-])", ({ b = "", m, v }, s) => (/^(?:the|a|his|her|their|my|your|our|its|and) $/.test(b) || /\b(?:what|all|everything|whatever|best|anything|much)\b/.test(s.low.slice(0, s.low.indexOf(`${m} to ${v}`))) ? null : to(`${m} ${v}`, BASE_WHY))),
  rule("lets-to", "", `(?<m>let's|why don't we|why don't you|(?:can|could|would|will|shall) (?:you|we|i|he|she|they)|needn't|(?:let|made|makes|make) (?:me|him|her|us|them)) to (?<v>${V}|be)`, "(?![\\w'-])", ({ m, v }) => to(`${m} ${v}`, "Ở đây là **động từ nguyên mẫu**, không có to: let's go, could you help, let me see.")),
  rule("modal-form", "\\b", `(?<m>can|can't|cannot|could|couldn't|must|mustn't|should|shouldn't|might|will|won't|would|wouldn't|do not|does not|did not|don't|doesn't|didn't) (?<adv>(?:always|never|also|really|probably) )?(?<v>${OS}|${OP}|${P}|${G})`, "(?![\\w'-])", ({ m, adv = "", v }, s, was) => (/\b(?:the|a|this|that|my|your|his|her|their|our)\s*$/.test(s.low.slice(0, s.low.indexOf(was))) ? null : to(`${m} ${adv}${base(v!)}`, BASE_WHY))),
  rule("modal-form", "(?:^|[,;:] |\\b(?:what|where|when|why|how|who|time|long|often|much|and|but) )", `(?<m>do|does|did|can|could|will|would|should|shall) (?<who>i|you|he|she|it|we|they|(?:${MY}) (?:${FAMILY})) (?<v>${S}|${P}|${G})`, "(?![\\w'-])", ({ m, who, v }) => to(`${m} ${who} ${base(v!)}`, BASE_WHY)),
  rule("modal-form", "\\b", `(?<who>i|you|we|they|he|she|it|(?:${MY}) (?:${FAMILY})) (?<m>can|could|must|should|will|don't|doesn't|didn't) (?<v>${S})`, "(?![\\w'-])", ({ who, m, v }) => to(`${who} ${m} ${base(v!)}`, BASE_WHY)),
  rule("modal-form", "\\b", "(?<m>must|should|can|could|will|might|would) (?<be>is|are|am|was|were)", "\\b", ({ m }, s, was) => (/\b(?:the|a|this|that|your|his|her|what|as i|as you|as we|as they|than i|than you) $/.test(s.low.slice(0, s.low.indexOf(was))) ? null : to(`${m} be`, "Sau can, must, should, will là **be**, không phải is, are."))),
  rule("do-can", "^", "do (?<who>you|we|they|i) (?<m>can|must|should|will)", "\\b", ({ who, m }) => to(`${m} ${who}`, "Can, must, should tự đứng lên đầu câu hỏi, không cần do: Can you swim?")),
  rule("do-does", "(?:^|\\b(?:what|where|when|why|how|time|long|often|much|many|\\w+s) )", `do (?<who>he|she|it|(?:${MY}) (?:${FAMILY}))`, "\\b", ({ who }, s) => (s.question ? to(`does ${who}`, "Hỏi về he, she, it hoặc một người thì dùng **does**.") : null)),
  rule("question-order", "^(?:so |and |but )?", `(?<q>what time|how long|how often|where|when|why|what|how) (?<who>you|we|they|he|she|it|(?:${MY}) (?:${FAMILY})|the (?:train|bus|plane|film|shop|lesson|class|meeting|bank|museum)) (?<v>${V}|${S}|${P})`, "(?![\\w'-])", ({ q, who, v }, s) => {
    if (!s.question || (q === "when" && s.low.includes(","))) return null;
    const does = verb(v!).s === v ? "does" : !VERBS.has(v!) && PASTS.includes(v!) ? "did" : /^(?:you|we|they)$/.test(who!) ? "do" : "does";
    return to(`${q} ${does} ${who} ${base(v!)}`, "Câu hỏi cần **do, does, did** đứng trước chủ ngữ, rồi động từ nguyên mẫu.");
  }),
  rule("question-order", "^", `(?<q>what time|where|when|why|how|what) (?<np>(?:${MY}|the|this|that) \\w+(?: \\w+)?|he|she|it|they|you|we) (?<be>is|are|was|were)`, "(?=\\?| \\w+\\?)", ({ q, np, be }, s) => (s.question ? to(`${q} ${be} ${np}`, "Trong câu hỏi, **is, are, was** đứng trước chủ ngữ.") : null)),
  rule("indirect", "\\b(?:could you tell me|can you tell me|do you know|i don't know|i'm not sure|i wonder|asked me|tell me) ", `(?<q>what time|where|when|why|how) (?<be>is|are|was|were|does|do|did) (?<np>the \\w+|this|that|my \\w+|your \\w+|he|she|it|they|you|i|we)`, "\\b", ({ q, be, np }) => to(/^d/.test(be!) ? `${q} ${np} …` : `${q} ${np} … ${be}`, "Câu hỏi nằm trong một câu khác thì xếp như câu kể: chủ ngữ trước, động từ sau, **không dùng do, does, did**.")),

  // ---- have + participle ----
  rule("perfect", "\\b", `(?<h>have|has|had|haven't|hasn't|hadn't|'ve) (?<adv>(?:just|already|never|ever|not|always|recently|also) )?(?<v>${OP}|see|eat|go|take|write|give|speak|break|choose|forget|know|begin|finish|visit)`, "(?![\\w'-])", ({ h, adv = "", v }) => (h === "had" && v === "better" ? null : to(`${h} ${adv}${verb(v!).pp}`, "Sau have, has, had là **phân từ hai** (cột ba): have seen, has gone, had eaten."))),
  rule("perfect", "\\b", `(?<h>have|has) (?<who>you|he|she|they|we|it) (?<adv>(?:ever|already|just) )?(?<v>${OP}|see|eat|go|take|write|give|speak|visit)`, "(?![\\w'-])", ({ h, who, adv = "", v }) => to(`${h} ${who} ${adv}${verb(v!).pp}`, "Sau have, has là **phân từ hai** (cột ba): Have you ever eaten…?")),
  rule("born", CLAUSE, `(?<who>i|he|she|we|they|you|(?:${MY}) (?:${FAMILY})) born`, "\\b", ({ who }) => to(`${who} ${/^(?:we|they|you)$/.test(who!) ? "were" : "was"} born`, "“Sinh ra” là **was born, were born**.")),
  rule("was-happened", "\\b", `(?<be>is|was|are|were) (?<v>happened|died|arrived|appeared|disappeared|existed|belonged)`, "\\b", ({ v }) => to(v!, "Động từ này **không có bị động**: bỏ was, were.")),

  rule("passive", "\\b", "(?<be>was|were|been|be) (?<v>build|make|write|sell|give|take|send|invite|steal|break|choose|teach|pay|speak|arrest|fill|repair|hold)", "(?= (?:in|by|to|at|on|yesterday|before|last|next|every|here|for)\\b|[.,!?]|$)", ({ be, v }, s, was) => (/\b(?:do|does|did)\b/.test(s.low.slice(0, s.low.indexOf(was))) ? null : to(`${be} ${VERBS.get(v!)?.pp ?? `${v}ed`}`, "Bị động là **be + phân từ hai**: was built, were invited.")),
  ),
  rule("have-ing", "\\b", "(?<h>have|has|'ve) (?<v>waiting|working|living|learning|studying)", "(?= (?:for|since|here|in|at)\\b)", ({ h, v }) => to(`${h} been ${v}`, "Hiện tại hoàn thành tiếp diễn: have **been** + động từ thêm -ing.")),
  rule("stative", "\\b", "(?<be>am|is|are|was|were|been|'m|'re) (?<v>knowing|liking|wanting|needing|believing|preferring)", "\\b", ({ v }) => to(null, `**${v![0].toUpperCase()}${base(v!).slice(1)}** chỉ trạng thái, không dùng ở thì tiếp diễn.`)),
  rule("since-now", `(?:^|[,;] |\\b(?:and|but) )`, `(?<who>i|we|they|he|she)(?<be> am|'m| are|'re| is|'s) (?<v>living|working|learning|studying|waiting|staying|teaching)`, "(?= [^,.;]*\\bsince (?:\\d{4}|last|yesterday|i was|he was|she was|childhood|january|february|march|april|may|june|july|august|september|october|november|december)\\b)", ({ who, v }) => to(`${who} ${/^(?:he|she)$/.test(who!) ? "has" : "have"} been ${v}`, "Bắt đầu trong quá khứ và còn tới bây giờ (since …): **have been** + -ing.")),
  rule("since-now", `(?:^|[,;] |\\b(?:and|but) )`, `(?<who>i|we|they|he|she) (?<v>live|lives|work|works|learn|learns|study|studies|know|knows|teach|teaches)`, "(?= [^,.;]*\\bsince (?:\\d{4}|last|i was|he was|she was|childhood)\\b)", ({ who, v }) => to(`${who} ${/^(?:he|she)$/.test(who!) ? "has" : "have"} ${(VERBS.get(v!) ?? verb(v!)).pp}`, "Bắt đầu trong quá khứ và còn tới bây giờ (since …): **have, has** + phân từ hai.")),

  // ---- to + verb, -ing ----
  rule("to-form", "\\b", `(?<a>want|wants|wanted|need|needs|decide|decided|hope|hopes|plan|plans|learn|learned|try|tried|have|has|had|going|like|love|would like|able|started|began) to (?<v>${OS}|${OP}|${P}|${G})`, "(?![\\w'-])", ({ a, v }) => (a === "going" && /ing$/.test(v!) ? to(`going ${v}`, "Đi làm một hoạt động là **go** + động từ thêm -ing, không có to: go swimming.") : to(`${a} to ${base(v!)}`, "Sau to ở đây là **động từ nguyên mẫu**."))),
  rule("verb-ing", "\\b", `(?<a>enjoy|enjoys|enjoyed|finish|finished|avoid|avoids|avoided|suggest|suggests|suggested|practise|practice|consider|gave up|give up|feel like|don't mind|doesn't mind|would you mind|deny|denied|can't stand) to (?<v>${V}|be)`, "(?![\\w'-])", ({ a, v }) => to(`${a} ${v === "be" ? "being" : verb(v!).ing}`, ING_WHY)),
  rule("verb-ing", "\\b", `(?<a>look forward|looking forward|looks forward|looked forward) to (?<v>${V}|be)`, "(?![\\w'-])", ({ a, v }) => (["visit", "party", "change", "work", "dance", "rest", "travel", "talk", "chat", "walk", "drink"].includes(v!) ? null : to(`${a} to ${v === "be" ? "being" : verb(v!).ing}`, "To trong **look forward to** là giới từ, nên động từ sau nó thêm -ing."))),
  rule("used-to", `\\b(?:i|you|we|he|she)(?:'m|'re|'s| am| are| is| was| were| get| got|'m getting|'m slowly getting| am getting) (?:not |now |already )?`, `used to (?<v>${V})`, "(?![\\w'-])", ({ v }, s) => (/\bwas used\b|\bwere used\b/.test(s.low) ? to(`used to ${v}`, "Thói quen ngày xưa là **used to** + động từ, không có was: I used to swim.") : to(`used to ${verb(v!).ing}`, "“Đã quen với” là be **used to** + động từ thêm -ing."))),
  rule("used-to", CLAUSE, `(?<who>i|we|they|you|he|she|(?:${MY}) (?:${FAMILY})) (?:use|uses) to (?<v>${V}|be)`, "(?![\\w'-])", ({ who, v }) => to(`${who} used to ${v}`, "“Ngày xưa từng” là **used to**, có chữ d.")),
  rule("used-to", CLAUSE, `(?<who>i|we|they|he|she|(?:${MY}) (?:${FAMILY})) used to (?<v>${G})`, "(?![\\w'-])", ({ who, v }) => to(`${who} used to ${base(v!)}`, "“Ngày xưa từng” là **used to** + động từ nguyên mẫu. (Be used to + -ing là “đã quen với”.)")),
  rule("suggest-to", "\\b", "(?<v>suggest|suggests|suggested) (?<o>me|him|her|us|them) to", "\\b", ({ v, o }) => to(`${v} that ${{ me: "I", him: "he", her: "she", us: "we", them: "they" }[o!]}`, "Không nói suggest someone to do: **suggest that** I go, hoặc suggest **going**.")),
  rule("insist-on", "\\b", `(?<v>insist|insists|insisted) to (?<w>${V})`, "(?![\\w'-])", ({ v, w }) => to(`${v} on ${verb(w!).ing}`, "**Insist on** + động từ thêm -ing.")),
  rule("so-that-to", "\\b", "so that to", "\\b", () => to("to", "Để làm gì: **to** + động từ, hoặc **so that** + cả một câu.")),
  rule("prep-ing", "\\b", `(?<p>after|before|without|for|about|of|by|interested in|good at|bad at|instead of|tired of|afraid of|(?:thinking|think|dreaming) (?:of|about) to) (?<v>${OV}|open|finish|read|cook|clean|wash|renew|watch|call|check|repair)`, "(?= (?:a|an|the|my|your|his|her|our|their|to|with|it|them|him|me|us|english|home|school|university|work|dinner|lunch|breakfast|some|new|vietnamese|too)\\b)", ({ p: before, v }, s) => {
    const p = before!.replace(/ to$/, "");
    if (/\bkind of$/.test(s.low.slice(0, s.low.indexOf(`${before} ${v}`) + before!.length))) return null;
    if (!VERBS.has(v!)) return to(p === "for" ? `to ${v}` : null, "Sau giới từ, động từ thêm **-ing**; nói để làm gì thì dùng **to** + động từ.");
    if (/^(?:do|have|like)$/.test(v!) && /\bwhat|\bdo you/.test(s.low)) return null;
    return p === "for" ? to(`to ${v}`, "Nói để làm gì thì dùng **to** + động từ, không dùng for: I went there to buy some bread.") : to(`${p} ${verb(v!).ing}`, "Sau giới từ, động từ thêm **-ing**.");
  }),
  rule("want-to", "\\b", `(?<a>(?:i|we|they|you|he|she) (?:(?:don't|doesn't|didn't|really|also) )?(?:want|wants|wanted|hope|hopes|hoped|decided|decide|plan|would like|'d like)|(?:i|we|they|you|he|she)'d like|would you like) (?<v>${any(ONLY_VERBS.filter((v) => !["see", "think", "believe", "know"].includes(v)))}|come|play|watch|call|help)`, "(?![\\w'-])", ({ a, v }) => (/hope/.test(a!) && /^(?:get|go|enjoy)$/.test(v!) ? null : to(`${a} to ${v}`, "Giữa hai động từ này cần **to**."))),
  rule("want-ing", "\\b", `(?<a>want|wants|wanted|decide|decided|hope|hopes|promise|promised|hesitate) (?<v>${any(ONLY_VERBS.map((v) => VERBS.get(v)!.ing))}|calling|contacting|helping)`, "\\b", ({ a, v }) => to(`${a} to ${v === "contacting" ? "contact" : base(v!)}`, "Sau động từ này là **to** + động từ nguyên mẫu.")),
  rule("like-ing", "\\b(?:i|you|we|they|he|she|(?:" + MY + ") (?:" + FAMILY + ")) (?:(?:don't|doesn't|really|also) )?", `(?<a>like|likes|love|loves|hate|hates|enjoy|enjoys) (?<v>${any(ONLY_VERBS.filter((v) => !["think", "say", "know"].includes(v)))}|read|play|cook|watch|swim)`, "(?![\\w'-])(?! that\\b)", ({ a, v }) => to(`${a} ${verb(v!).ing}`, "Nói sở thích: **like, love, enjoy** + động từ thêm -ing.")),
  rule("go-to-ing", "\\b", "(?<a>go|goes|went|going) to (?<v>shopping|swimming|fishing|camping|jogging|running|hiking|sightseeing|dancing|skiing|cycling)", "\\b(?! (?:club|class|classes|centre|center|lesson|lessons|pool|school|area|spot|spots|mall|competition|store))", ({ a, v }) => to(`${a} ${v}`, "Đi làm một hoạt động là **go** + động từ thêm -ing, không có to.")),

  // ---- the past ----
  rule("past", `^(?:${longAgo}|on (?:sunday|saturday) last week),? `, `(?<who>i|we|they|you|he|she|it|(?:${MY}) (?:${FAMILY})|the weather) (?<adv>${ADV})(?<v>am|is|are|${V}|${S})`, "(?![\\w'-])", ({ who, adv = "", v }) => {
    if (SAME_PAST.has(v!)) return null;
    const past = v === "am" || v === "is" ? "was" : v === "are" ? "were" : (VERBS.get(v!) ?? verb(v!)).past;
    return to(`${who} ${adv}${past}`, "Việc đã xong ở một lúc trong quá khứ (yesterday, last week, … ago): dùng **quá khứ đơn**.");
  }),
  rule("past", "^", `(?<who>i|we|they|he|she|(?:${MY}) (?:${FAMILY})) (?<v>go|goes|buy|buys|meet|meets|see|sees|eat|eats|visit|visits|play|plays|watch|watches|come|comes|do|does|make|makes|take|takes|stay|stays|cook|cooks|travel|travels|write|writes|arrive|arrives|finish|finishes)`, `(?= [^,;]*\\b${longAgo})`, ({ who, v }, s) => (pastWords.test(s.low) || /\b(?:from|of|about|than|since) last\b/.test(s.low) ? null : to(`${who} ${(VERBS.get(v!) ?? verb(v!)).past}`, "Câu có yesterday, last …, … ago thì động từ ở **quá khứ đơn**."))),
  rule("perfect-past", CLAUSE, `(?<who>i|we|they|you|he|she|(?:${MY}) (?:${FAMILY})) ?(?<h>have|has|'ve) (?<adv>(?:just|already|never) )?(?<v>${PP}|been|\\w+ed)`, `(?= [^,;.]*\\b${longAgo})`, ({ who, v }, s, was) => {
    const rest = s.low.slice(s.low.indexOf(was) + was.length);
    if (/\b(?:since|from|over|for|until|than|of|about)\b/.test(rest) || pastWords.test(rest) || !VERB_OF.has(v!)) return null;
    return to(`${who} ${verb(v!).past}`, "Đã nói rõ lúc nào (yesterday, last …, … ago) thì dùng **quá khứ đơn**, không dùng have, has.");
  }),
  rule("since-for", "\\b", `since (?<n>(?:${NUMBER}|a few|many|several) (?:minutes|hours|days|weeks|months|years))`, "(?! ago)\\b", ({ n }) => to(`for ${n}`, "**For** + khoảng thời gian (for three years), **since** + mốc bắt đầu (since 2020).")),
  rule("yesterday-night", "\\b", "yesterday night", "\\b", () => to("last night", "“Tối qua” là **last night**.")),

  // ---- joining clauses ----
  rule("although-but", "^(?:although|though|even though)\\b[^.!?]*?,? ", "but|however", "(?= (?:i|he|she|it|we|they|you|the|my|there|this)\\b)", (_, s) => (/\bnothing but\b/.test(s.low) ? null : to("", "Đã có **although** thì không dùng thêm but. Bỏ một trong hai."))),
  rule("because-so", "^(?:because|as|since) (?!of)[^,.!?]*,? ", "so", "(?= (?:i|he|she|it|we|they|you|the|my|there|this)\\b)", () => to("", "Đã có **because** thì không dùng thêm so. Bỏ một trong hai.")),
  rule("despite-of", "\\b", "despite of|in spite(?! of)", "\\b", (_, __, was) => to(was === "despite of" ? "despite" : "in spite of", "**Despite** không có of; **in spite of** thì có.")),
  rule("if-will", "", `^(?<c>if|unless|when|as soon as|before|after|until) (?<who>i|you|he|she|it|we|they|(?:${MY}) (?:${FAMILY})) (?<w>will|won't|'ll) (?<v>${V}|be)`, "(?![\\w'-])", ({ c, who, w, v }, s) => {
    if (s.question && c === "when") return null;
    const one = /^(?:he|she|it|my|your|his|her|our|their)/.test(who!);
    return to(`${c} ${who} ${w === "won't" ? (one ? "doesn't " : "don't ") + v : v === "be" ? (who === "i" ? "am" : one ? "is" : "are") : one ? verb(v!).s : v}`, "Sau if, when, before… nói về tương lai vẫn dùng **hiện tại đơn**; will ở vế kia.");
  }),
  rule("if-will", "\\b", `(?<c>by the time|as soon as|in case|provided that|as long as) (?<who>i|you|he|she|it|we|they) (?<w>will|'ll) (?<v>${V}|be)`, "(?![\\w'-])", ({ c, who, v }) => {
    const one = /^(?:he|she|it)$/.test(who!);
    return to(`${c} ${who} ${v === "be" ? (who === "i" ? "am" : one ? "is" : "are") : one ? verb(v!).s : v}`, "Sau by the time, as soon as, in case… nói về tương lai vẫn dùng **hiện tại đơn**.");
  }),
  rule("if-would", "\\b", "if (?<who>i|he|she|they|we|you) would have", "\\b", ({ who }) => to(`if ${who} had`, "Vế **if** không dùng would: If I had more money, I would…")),
  rule("if-would", "^if (?:i|he|she|they|we|you|it) (?:knew|were|won|had (?:a|an|the|more|enough|some)) ?[^,]*, ", "(?<who>i|he|she|they|we|you|it) (?:will|'ll)", "\\b", ({ who }) => to(`${who} would`, "Điều không có thật ở hiện tại: If + quá khứ đơn, vế kia dùng **would**.")),
  rule("suppose-if", "^", "suppose if", "\\b", () => to("suppose", "**Suppose** đã có nghĩa “giả sử”, không thêm if.")),
  rule("unless-not", "", `unless (?<who>i|you|he|she|it|we|they) (?:don't|doesn't)`, "\\b", ({ who }) => to(`if ${who} …n't`, "**Unless** đã có nghĩa “trừ khi, nếu không”, nên không thêm not.")),
  rule("wish", "\\b", "(?<who>i|he|she|we|they) (?<w>wish|wishes) (?<x>i|he|she|we|they|you|it) (?<m>can|will|am|is|are|have|has|don't)", "\\b", ({ who, w, x, m }) => to(`${who} ${w} ${x} ${{ can: "could", will: "would", am: "were", is: "were", are: "were", have: "had", has: "had", "don't": "didn't" }[m!]}`, "Sau **wish**, điều không có thật lùi về quá khứ: I wish I could.")),

  rule("despite-clause", "\\b", "despite (?<who>i|he|she|it|we|they|there) (?<v>was|were|is|are|am|had|has|have|did|didn't)", "\\b", ({ who, v }) => to(`although ${who} ${v}`, "**Despite** đi với danh từ hoặc -ing; đi với cả một câu thì dùng **although**.")),
  rule("which-means", ", ", "what (?<v>means|meant)", "\\b", ({ v }) => to(`which ${v}`, "Nói thêm về cả câu trước thì dùng **which**.")),
  rule("must-past", "^", `(?<who>i|we|he|she|they|you) must (?<v>${V})`, `(?= [^,;]*\\b${longAgo})`, ({ who, v }) => to(`${who} had to ${v}`, "Must không có quá khứ: “đã phải” là **had to**.")),

  // ---- order ----
  rule("yes-i", "^(?:yes|yeah), ", "(?<x>i'm|he's|she's|it's|we're|they're|you're)", "(?=[.!]?$)", ({ x }) => to(x!.replace("'m", " am").replace("'s", " is").replace("'re", " are"), "Trả lời ngắn với yes thì nói đủ: Yes, I **am**.")),
  rule("yes-i", "^(?:yes|yeah), ", "(?<who>i|he|she|they|we) (?<v>like|likes|want|wants)", "(?=[.!]?$)", ({ who, v }) => to(`${who} ${/s$/.test(v!) ? "does" : "do"}`, "Trả lời ngắn bằng **do, does**: Yes, I do. Được mời thì nói Yes, please.")),
  rule("indirect", "\\b(?:could you tell me|can you tell me|do you know|i don't know|i'm not sure|i wonder|tell me) ", "(?<be>is|are|do|does|did|can) (?<np>there|the \\w+|he|she|it|they|you|we)", "\\b", ({ be, np }) => to(/^d/.test(be!) ? `if ${np} …` : `if ${np} ${be}`, "Hỏi “có … không” trong một câu khác thì cần **if**, rồi xếp như câu kể.")),
  rule("indirect", "\\bif ", "(?<m>could|can|would) (?<who>you|i|we)", "\\b", ({ m, who }) => to(`${who} ${m}`, "Sau **if** xếp như câu kể: if you could…")),
  rule("tag", "^(?:you|he|she|they|we|i)\\b.*, ", "isn't it", "(?=\\?)", (_, s) => (/\bit(?:'s| is)\b/.test(s.low) ? null : to(null, "Câu hỏi đuôi theo **chủ ngữ và động từ** của câu: You're new, aren't you? He works here, doesn't he?"))),
  rule("two-words", "\\b", "(?<v>call|called) back (?<o>me|him|her|us|them)|(?<w>pick|picked|wake|woke) up (?<q>me|him|her|us|them|it)|(?<t>turn|turned) (?<r>on|off|up|down) (?<z>it|them)|(?<y>put|throw|fill|write|take) (?<u>off|away|in|down) (?<k>it|them)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|at|after|before|later|now|when|tomorrow|today|because)\\b))", ({ v, o, w, q, t, r, z, y, u, k }) => to(v ? `${v} ${o} back` : w ? `${w} ${q} up` : t ? `${t} ${z} ${r}` : `${y} ${k} ${u}`, "Me, him, it, them đứng **giữa** hai chữ: call me back, turn it off.")),
  rule("colour-after", "\\b", "(?<d>a|an|the|my|this) (?<n>shirt|dress|t-shirt|jacket|hat|bag|car|skirt|coat|jumper|phone|bike) (?<c>white|black|red|blue|green|yellow|pink|brown|grey|orange|purple|big|small|new|old)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|for|because)\\b))", ({ d, n, c }) => to(`${d === "an" ? "a" : d} ${c} ${n}`, "Tính từ đứng **trước** danh từ: a white shirt.")),
  rule("colour-after", "\\b(?:have|has|got) ", "hair (?<c>long|short|black|brown|curly|straight|blonde)", END, ({ c }) => to(`${c} hair`, "Tính từ đứng **trước** danh từ: long hair.")),
  rule("very-like", "", `(?<who>i|you|we|they|he|she|(?:${MY}) (?:${FAMILY})) very (?<v>like|likes|love|loves|want|wants|enjoy|enjoys|miss|misses|hate|hates|need|needs)`, "\\b", ({ who, v }) => to(`${who} really ${v}`, "Very không đứng trước động từ. Dùng **really**, hoặc để **very much** ở cuối câu.")),
  rule("like-very-much", "\\b", "(?<v>like|likes|love|loves|enjoy|enjoys) very much (?<o>(?:the|my|this|that|your|his|her|our|their) \\w+(?: \\w+)?|\\w+)", "(?=[.,!?]|$)", ({ v, o }) => (/^(?:and|but|because|when|if|to|as|indeed|that|so|too|in|on|at)\b/.test(o!) ? null : to(`${v} ${o} very much`, "**Very much** đứng sau thứ mình thích: I like coffee very much."))),
  rule("every-day-place", "\\b(?:i|we|they|you|he|she|my \\w+) ", `(?<t>every (?:day|morning|evening|night|week|weekend)) (?<v>${V}|${S})`, "(?![\\w'-])", ({ t, v }) => to(`${v} … ${t}`, "Every day, every week đứng ở **đầu câu hoặc cuối câu**, không đứng giữa chủ ngữ và động từ.")),
  rule("enough", "\\b(?:not|isn't|wasn't|aren't|am|is|are|was|were|'m|'s) ", `enough (?<a>${OLD}|strong|big|interesting|experienced)`, "(?=[.,!?]|$| (?:to|for)\\b)", ({ a }) => to(`${a} enough`, "**Enough** đứng sau tính từ: old enough, và đứng trước danh từ: enough money.")),
  rule("well", `\\b(?:speak|speaks|spoke|sing|sings|swim|swims|play|plays|dance|dances|drive|drives|cook|cooks|write|writes)(?: (?:english|vietnamese|football|tennis|badminton|the piano|the guitar|chess|basketball|volleyball))? `, "(?<x>very |so |really |quite )good", END, ({ x = "" }) => to(`${x}well`, "Tả một việc được làm thế nào thì dùng **well**, không dùng good.")),
  rule("get-there", "\\b", "by foot", "\\b", () => to("on foot", "“Đi bộ” là **on foot**; by đi với xe: by bus, by bike.")),

  rule("adverb", "\\b(?:drive|drives|drove|speak|speaks|spoke|walk|walks|work|works|write|writes|sing|sings|sleep|sleeps|slept|listen|listens) ", "(?<x>very |so |more )?(?<a>careful|bad|beautiful|quiet|clear|quick|slow)", END, ({ x = "", a }) => to(`${x}${a}ly`, "Tả một việc được làm thế nào thì dùng trạng từ đuôi **-ly**.")),
  rule("adverb", "\\b(?:increase|increased|decrease|decreased|rose|rise|fell|fall|drop|dropped|grew|grow) ", "(?<a>sharp|dramatic|slow|rapid|steady|slight|significant|gradual|considerable)", "(?=\\s*(?:$|[.,;:!?)]|(?:in|last|by|from|to|between|during|over|and|but)\\b))", ({ a }) => to(a === "dramatic" ? "dramatically" : a === "steady" ? "steadily" : a === "gradual" ? "gradually" : a === "considerable" ? "considerably" : `${a}ly`, "Tả tăng, giảm thế nào thì dùng trạng từ đuôi **-ly**.")),
  rule("hardly", "\\b(?:work|works|worked|study|studies|studied) ", "hardly", END, () => to("hard", "“Chăm chỉ” là **hard**; hardly nghĩa là “hầu như không”.")),
  rule("smell-good", "\\b(?:smell|smells|taste|tastes|sounds|smelled|tasted) ", "(?<x>very |so |really )?well", END, ({ x = "" }) => to(`${x}good`, "Sau smell, taste, sound là **tính từ**: It smells good.")),
  rule("so-a", "\\b(?:is|was|it's) ", "so (?<d>a|an) (?<a>(?!few|lot|little|bit|many)\\w+ \\w+)", "\\b", ({ d, a }) => to(`such ${d} ${a}`, "Có danh từ đi sau thì dùng **such**: such a beautiful day.")),

  // ---- nouns ----
  rule("i-from", CLAUSE, "(?<who>i|he|she|we|they) from", "\\b", ({ who }) => to(`${who} ${who === "i" ? "am" : /^(?:he|she)$/.test(who!) ? "is" : "are"} from`, "Câu tiếng Anh cần có động từ: I **am** from Vietnam.")),
  rule("i-married", CLAUSE, "(?<who>i|he|she|we|they) married", "(?=\\s*(?:$|[.,;!?]|(?:and|but)\\b))", ({ who }) => to(`${who} ${who === "i" ? "am" : /^(?:he|she)$/.test(who!) ? "is" : "are"} married`, "“Đã có gia đình” là **be married**: I am married.")),
  rule("no-be-a", CLAUSE, `(?<np>(?:${MY}) (?:${FAMILY})) (?<d>a|an) (?<j>${JOB})`, "\\b", ({ np, d, j }) => to(`${np} is ${d} ${j}`, "Câu tiếng Anh cần có động từ: My sister **is** a student.")),
  rule("plural-is", CLAUSE, `(?<np>(?:${MY}) (?:parents|children|friends|(?:${FAMILY})s)) (?<be>is|was|has|doesn't)`, "\\b", ({ np, be }) => to(`${np} ${{ is: "are", was: "were", has: "have", "doesn't": "don't" }[be!]}`, "Chủ ngữ là **nhiều người**: are, were, have.")),
  rule("news-is", "^the news ", "(?<be>are|were|have)", "\\b", ({ be }) => to({ are: "is", were: "was", have: "has" }[be!]!, "**News** có s nhưng là số ít: the news is good.")),
  rule("much-these", "", "how much (?<be>is|was) (?<d>these|those)", "\\b", ({ be, d }) => to(`how much ${be === "is" ? "are" : "were"} ${d}`, "These, those chỉ nhiều thứ, nên đi với **are**.")),
  rule("how-old", "\\b", "how many years old", "\\b", () => to("how old", "Hỏi tuổi: **How old** are you?")),
  rule("this-is", "^(?:this|that|it)(?: is|'s) ", "(?<x>apple|bag|banana|bed|bike|boat|book|bottle|building|bus|car|cat|chair|computer|dog|door|egg|flower|hat|hotel|house|key|letter|magazine|newspaper|orange|park|pen|pencil|phone|photo|picture|restaurant|shirt|table|ticket|tree|village|watch|window)", "(?=[.!?]|$)", ({ x }) => to(`${/^[aeio]/.test(x!) ? "an" : "a"} ${x}`, "Một thứ đếm được phải có **a, an**: This is a pen.")),
  rule("these-one", "\\b", `(?<a>(?:these|those|they) are (?:${MY})) (?<x>${ONE})`, "(?=[.!?,]|$)", ({ a, x }) => to(`${a} ${COUNTED.get(x!)}`, MANY_WHY)),
  rule("a-jobs", "\\b", `(?<d>a|an) (?<x>(?:${JOB})s)`, "\\b(?!')", ({ x }) => to(x!, "A, an chỉ đi với **một** người. Nhiều người thì bỏ a, an.")),
  rule("nationality", "\\bnationality is ", "(?<x>vietnam|japan|china|korea|england|france|germany|america)", "\\b", ({ x }) => to({ vietnam: "Vietnamese", japan: "Japanese", china: "Chinese", korea: "Korean", england: "British", france: "French", germany: "German", america: "American" }[x!]!, "Quốc tịch là **tính từ**: Vietnamese; Vietnam là tên nước.")),
  rule("nationality", "\\b(?:am|is|are|was|were|come|comes|'m|'s) from ", "(?<x>vietnamese|japanese|chinese|korean|french|german|american|english)", END, ({ x }) => to({ vietnamese: "Vietnam", japanese: "Japan", chinese: "China", korean: "Korea", french: "France", german: "Germany", american: "America", english: "England" }[x!]!, "Sau from là **tên nước**: from Japan.")),
  rule("n-times", "\\b", "(?<n>two|three|four|five|six|2|3|4|5) time a", "(?= (?:day|week|month|year)\\b)", ({ n }) => to(/^(?:two|2)$/.test(n!) ? "twice a" : `${n} times a`, "Hai lần là **twice**, ba lần trở lên là three **times**.")),
  rule("works", "\\b", "(?<d>many|a lot of|lots of|much|too many) works", "(?=\\s*(?:$|[.,;!?]|(?:to|today|at|and|but|because|every|this)\\b))", () => to("a lot of work", "“Công việc” là **work**, không đếm được: a lot of work.")),
  rule("thousands", `\\b(?:${NUMBER}|\\w+) (?:hundred )?`, "(?<x>hundred|thousand|million)s", "(?= (?:dong|people|dollars|pounds|kilometres)\\b)", ({ x }) => to(x!, "Sau một con số, hundred, thousand, million **không thêm s**.")),
  rule("every-of", "\\b", "every of", "\\b", () => to("each of", "Nói từng cái trong một nhóm: **each of** the…, hoặc every one of the….")),
  rule("of-they", "\\b", "(?<d>both|all|some|one|none|many|most|two) of (?<x>they|we)", "\\b", ({ d, x }) => to(`${d} of ${x === "they" ? "them" : "us"}`, "Sau of dùng **them, us**.")),
  rule("neither-and", "\\b", "neither (?<a>\\w+) and", "\\b", ({ a }) => to(`neither ${a} nor`, "**Neither** … **nor** …")),
  rule("has-tall", `${CLAUSE}`, "(?<who>i|he|she|it|we|they) (?<h>have|has) (?<a>(?:very |so )?(?:tall|short|old|young|happy|tired|hungry|thirsty|thin|beautiful|friendly|sad|busy|sick|ill))", "(?=[.,!?]|$| (?:and|but)\\b)", ({ who, a }) => to(`${who} ${who === "i" ? "am" : /^(?:he|she|it)$/.test(who!) ? "is" : "are"} ${a}`, "Tính từ đi với **to be**: She is tall.")),
  rule("a-hair", "\\b", "an? (?<a>(?:(?:very|long|short|black|white|brown|curly|straight|blonde|grey|beautiful),? )+)hair", "\\b(?! ?(?:cut|dresser|salon|clip|style|colour))", ({ a }) => to(`${a}hair`, "**Hair** (mái tóc) không đếm được, không có a.")),
  rule("ill", `(?:^|[,;:] |\\b(?:and|but|because|so|when) )(?:i|he|she|(?:${MY}) (?:${FAMILY}))`, "(?<be> am| is|'m|'s) (?:a |an )?(?<x>headache|fever|cough|toothache|stomach ache|stomachache|sore throat|cold(?=[.,] (?:i|my) (?:nose|have)))", "\\b", ({ be, x }) => to(`${/m$/.test(be!) ? " have" : " has"} a ${x}`, "Bị đau, bị sốt: **have a** headache, have a fever.")),
  rule("one-of", "\\b", `one of (?<d>my|the|your|his|her|our|their|these|those) (?<a>(?:best|good|close|old|new|favourite|biggest|most \\w+) )?(?<n>${ONE})`, END, ({ d, a = "", n }) => (n === "family" ? null : to(`one of ${d} ${a}${COUNTED.get(n!)}`, "Một **trong nhiều**: sau one of là danh từ số nhiều."))),
  rule("plural", "\\b(?!number )", `(?<n>${NUMBER}|many|several|a few|few|these|those|both|a lot of|lots of) (?<a>(?:good|new|old|big|small|close|beautiful|young|different|other|more|main|important) )?(?<x>${ONE})`, END, ({ n, a = "", x }, s) => ((/^\d+$/.test(n!) && Number(n) > 1900) || (/lot/.test(n!) && x === "time") || /\bnumber \d/.test(s.low) || (n === "many" && x === "time") ? null : to(`${n} ${a}${COUNTED.get(x!)}`, MANY_WHY))),
  rule("singular", "\\b", `(?<d>every|each|another|a|an) (?<x>${MANY})`, END, ({ d, x }) => {
    if (d === "another" && x === "people") return to("other people", "Another + một người, một thứ. Số nhiều thì dùng **other**.");
    if (x === "people") return to(d === "every" || d === "each" ? "everyone" : "a person", "People là số nhiều.");
    const one = [...COUNTED].find(([, many]) => many === x)![0];
    return to(d === "another" ? `another ${one}` : `${d} ${one}`, `**${d![0].toUpperCase()}${d!.slice(1)}** đi với một người, một thứ: danh từ số ít.`);
  }),
  rule("others", "\\b", `others (?<x>${MANY})`, "\\b", ({ x }) => to(`other ${x}`, "Đứng trước danh từ thì dùng **other**, không có s.")),
  rule("each-others", "\\b", "each others'?", "(?![\\w'])(?! \\w+s\\b)", () => to("each other", "**Each other**, không có s.")),
  rule("a-uncounted", "\\b", `(?<d>a|an) (?<x>${NOT_COUNTED})`, "(?=\\s*(?:$|[.,;:!?)]|(?:about|for|from|on|to|and|but|because|in|with|today|every)\\b))", ({ x }, s) => (x === "knowledge" || /\b(?:such|quite|what) an? /.test(s.low) ? null : to(x === "homework" || x === "work" ? x! : `some ${x}`, UNCOUNTED_WHY))),
  rule("many-uncounted", "\\b", `(?<d>how many|too many|so many|many|a few) (?<x>${NOT_COUNTED}|water|help|fun|time)`, END, ({ d, x }) => (x === "time" ? to(`${d} times`, "“Nhiều lần” là **many times**; “nhiều thời gian” là a lot of time.") : to(`${d === "many" ? "a lot of" : d === "a few" ? "a little" : d!.replace("many", "much")} ${x}`, `Danh từ không đếm được đi với **much, a lot of**, không đi với many.`))),
  rule("much-counted", "\\b", `(?<d>how much|too much|so much|much) (?<x>${MANY})`, END, ({ d, x }) => to(`${d!.replace("much", "many")} ${x}`, "Người và vật đếm được đi với **many**, không đi với much.")),
  rule("a-lot", "\\b", `a lot (?<x>people|friends|time|money|food|work|things|books|homework|places|${MANY})`, "\\b", ({ x }) => to(`a lot of ${x}`, "Trước danh từ phải đủ ba chữ **a lot of**.")),
  rule("most-of", "\\b", "(?<d>most|all|some|many) of (?<x>people|students|children|vietnamese people|women|men|companies|young people)", "\\b", ({ d, x }) => to(`${d} ${x}`, "**Most** people, hoặc most of **the** people: có of thì phải có the, my…")),
  rule("job", `(?:^|[,;:] |\\b(?:and|but|because|so|when|that) )(?:i|he|she|you|(?:${MY}) (?:${FAMILY}))(?: am| is| are| was| were|'m|'s|'re) `, `(?<a>(?:good|great|famous|young|very good|new|english|university|primary school|high school|software|bank|office|factory) )?(?<j>${JOB})`, "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|at|in|who|with|now|for|from)\\b))", ({ a = "", j }) => to(`${/^[aeiou]/.test(a || j!) && !/^uni/.test(a) ? "an" : "a"} ${a}${j}`, "Nói nghề của **một** người phải có **a, an**: I am a teacher.")),
  rule("job", "\\b(?:work|works|worked|working) as ", `(?<j>${JOB})`, "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|at|in|for)\\b))", ({ j }) => to(`${/^[aeiou]/.test(j!) ? "an" : "a"} ${j}`, "Nói nghề của **một** người phải có **a, an**: work as a nurse.")),
  rule("a-an", "(?:^|[a-z',] )", "a (?<x>(?:[aeio]|u(?!na|ni(?!n|m)|s|t|k|r|ku|biq|\\b))[a-z]+)", "(?![\\w'])", ({ x }, s, was) => (/^(?:and|in|is|of|or|on|at|as|are|if|it|its|eu\w*|one|once|ewe|also|again|about|after|all)$/.test(x!) || /[A-Z]{2}/.test(s.text.slice(s.low.indexOf(was), s.low.indexOf(was) + was.length)) ? null : to(`an ${x}`, "Trước âm nguyên âm (a, e, i, o, u) dùng **an**."))),
  rule("a-an", "\\b", "an (?<x>(?!hour|honest|honou?r|heir|herb|x|[aeiou])[a-z]{2,}|university|uniform|useful|used|european|union|unique|usual|one)", "(?![\\w'-])", ({ x }, s, was) => (/[A-Z]/.test(s.text.slice(s.low.indexOf(was) + 3, s.low.indexOf(was) + was.length)) || (/A/.test(s.text[s.low.indexOf(was)]) && s.low.indexOf(was) > 0) ? null : to(`a ${x}`, "Trước âm phụ âm dùng **a**."))),
  rule("double-subject", "^", `(?<np>(?:${MY}) (?:${FAMILY})) (?<who>he|she) (?<v>is|was|has|can|will|${OS}|works|lives|likes|loves)`, "\\b", ({ np, v }) => to(`${np} ${v}`, "Một câu chỉ cần **một chủ ngữ**: đã nói my mother thì bỏ she.")),
  rule("pronoun", "\\b(?:with|for|to|from|about|of|between|help|helps|helped|love|loves|call|called|visit|visited|give|gave|tell|told|invite|invited|miss) ", "(?<x>he|she|they|we|i)", "(?=\\s*(?:$|[.,;:!?)]|(?:every|very|a lot|because|and|at|on)\\b))", ({ x }) => to({ he: "him", she: "her", they: "them", we: "us", i: "me" }[x!]!, "Sau động từ và giới từ dùng **me, him, her, us, them**.")),
  rule("mine", "(?:\\b(?:this|that|it|book|phone|bag|car|house|one|these|those)(?: is| are|'s)|^(?:is|are) (?:this|that|these|those)(?: \\w+)?) ", "(?<x>my|your|her's|your's|their's|our's)", "(?=\\s*(?:$|[.,;:!?)]))", ({ x }) => to({ my: "mine", your: "yours", "her's": "hers", "your's": "yours", "their's": "theirs", "our's": "ours" }[x!]!, "Đứng một mình, không có danh từ theo sau: **mine, yours, hers**, không có dấu phẩy trên.")),
  rule("years-old", "", `(?<who>i|he|she|(?:${MY}) (?:${FAMILY})) (?:have|has|'ve got|have got|has got) (?<n>\\d+|\\w+(?:-\\w+)?) years? old`, "\\b", ({ who, n }) => to(`${who} ${who === "i" ? "am" : "is"} ${n} years old`, "Nói tuổi bằng **to be**: I am 25 years old, không dùng have.")),
  rule("years-old", "\\b(?:am|is|are|'m|'s|was) ", `(?<n>(?!one |1 )(?:\\d+|\\w+(?:-\\w+)?)) year old`, "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|now|so)\\b))", ({ n }) => to(`${n} years old`, MANY_WHY)),

  // ---- comparing, describing ----
  rule("more-er", "\\b", `(?:more|much more) (?<a>${ER})`, "\\b", ({ a }) => to(a!, `**${"-er"}** đã có nghĩa “hơn”, không thêm more. Muốn mạnh hơn thì nói much ${"cheaper"}.`)),
  rule("more-short", "\\b", `more (?<a>(?!good|bad)(?:${OLD}))`, "(?= than\\b)", ({ a }) => to(SHORT.get(a!)![0], "Tính từ ngắn thêm **-er**, không dùng more.")),
  rule("more-short", "\\bthe ", `most (?<a>${OLD})`, "\\b", ({ a }) => to(SHORT.get(a!)![1], "Tính từ ngắn thêm **-est**, không dùng most.")),
  rule("very-er", "\\b", `very (?<a>${ER})`, "\\b", ({ a }) => to(`much ${a}`, "Trước so sánh hơn dùng **much**, không dùng very.")),
  rule("as-er", "\\bas ", `(?<a>${ER})`, "(?= as\\b)", ({ a }) => to([...SHORT].find(([, [er]]) => er === a)![0], "Giữa as … as là tính từ **không thêm -er**.")),
  rule("than", `\\b(?:${ER}|more \\w+) `, "(?<x>then|that)", "(?= (?:me|my|the|his|him|her|this|that|before|mine|yours)\\b)", ({ x }, s) => (x === "that" && !/\b(?:is|are|was|were)\b/.test(s.low) ? null : to("than", "So sánh “hơn” dùng **than**."))),
  rule("bored", "", "(?<who>i|we)(?<be> am|'m| are|'re| was| were| feel| felt| get| got) (?<x>so |very |really |a bit |too |quite )?(?<a>boring|exciting|tiring|surprising|confusing|disappointing|interesting)", "\\b(?! (?:person|people|man|woman))", ({ who, be, x = "", a }) => to(`${who}${be} ${x}${a!.replace(/ing$/, "ed")}`, "Cảm giác của mình dùng đuôi **-ed** (I'm bored); thứ gây ra cảm giác ấy dùng -ing (the film is boring).")),
  rule("bored", "\\b(?:it|this|film|movie|book|story|lesson|job|game|party|trip|song|city|place)(?: is| was|'s) ", "(?<x>so |very |really |a bit |too |quite )?(?<a>bored|interested|excited|tired|surprised)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|because)\\b))", ({ x = "", a }) => to(`${x}${a!.replace(/ed$/, "ing")}`, "Tả một thứ thì dùng đuôi **-ing**: an interesting book.")),

  // ---- the right little word ----
  rule("day-on", "\\b", "(?<p>in|at) (?<d>(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?(?: (?:morning|afternoon|evening|night))?)", "\\b(?!')", ({ d }) => to(`on ${d}`, "Trước **ngày** dùng **on**: on Monday, on Sunday morning.")),
  rule("month-in", "\\b", "(?<p>on|at) (?<d>january|february|april|june|july|august|september|october|november|december)", "\\b(?! (?:the )?\\d)(?! (?:the )?(?:\\w+(?:st|nd|rd|th))\\b)(?!')", ({ d }) => to(`in ${d}`, "Trước **tháng, năm** dùng **in**: in May, in 2020.")),
  rule("year-in", "\\b", "(?<p>on|at) (?<d>(?:19|20)\\d\\d)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|because|with)\\b))", ({ d }) => to(`in ${d}`, "Trước **tháng, năm** dùng **in**: in May, in 2020.")),
  rule("clock-at", "\\b", `(?<p>in|on) (?<d>(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) o'clock|\\d+(?::\\d\\d)? ?[ap]\\.?m)`, "\\b", ({ d }) => to(`at ${d}`, "Trước **giờ** dùng **at**: at seven o'clock.")),
  rule("no-prep", "(?:^|\\b(?!(?:moved|move|stayed|stay|reflect|briefly|based|back|checked|came|went|was|be|focus) )\\w+ )", "(?<p>in|on|at) (?<d>yesterday|tomorrow|(?:last|next|this) (?:week|month|year|weekend|sunday|monday|tuesday|wednesday|thursday|friday|saturday))", "\\b(?!')", ({ d }) => to(d!, "Trước yesterday, tomorrow, last…, next…, this… **không có giới từ**.")),
  rule("holiday", "\\b(?:go|goes|went|going|am|is|are|was|were|be|'m|'re) ", "in holiday", END, () => to("on holiday", "“Đi nghỉ” là **on holiday**.")),
  rule("listen", "\\b", "(?<v>listen|listens|listened|listening) (?<o>music|songs|english|podcasts?|me|him|her|them|the (?:radio|teacher|news|music|song)|a (?:song|podcast)|my \\w+)", "\\b", ({ v, o }) => to(`${v} to ${o}`, "**Listen to** + thứ mình nghe.")),
  rule("wait", "\\b", "(?<v>wait|waits|waited|waiting) (?<o>me|him|her|them|us|you|the (?:bus|train|taxi)|my \\w+)", "\\b", ({ v, o }) => to(`${v} for ${o}`, "**Wait for** + người hoặc thứ mình đợi.")),
  rule("look-at", "\\b", "(?<v>look|looks|looked|looking) (?<o>me|him|them|the (?:picture|photo|board|map|screen|menu))", "\\b", ({ v, o }) => to(`${v} at ${o}`, "“Nhìn vào” là **look at**.")),
  rule("place", "\\b", "in front(?! of)", "(?= (?:the|my|our|your|his|her|a)\\b)", () => to("in front of", "“Phía trước” là **in front of**.")),
  rule("place", "\\b(?:is|are|was|were|'s|sit|sits|live|lives) ", "next", "(?= (?:the|my|our|a)\\b)", () => to("next to", "“Bên cạnh” là **next to**.")),
  rule("place", "\\b(?:is|are|was|were|'s|stop|just|house|flat|live|lives) ", "opposite (?:of|to)", "(?= (?:the|my|our|a)\\b)", () => to("opposite", "**Opposite** đi thẳng với nơi chốn, không có of.")),
  rule("place", "\\b", "between the (?<a>\\w+) with", "(?= the\\b)", ({ a }) => to(`between the ${a} and`, "**Between** … **and** …")),
  rule("turn", "\\b", "(?<v>turn|turned) to (?<o>left|right)", "\\b", ({ v, o }) => to(`${v} ${o}`, "“Rẽ trái, rẽ phải” là **turn left, turn right**.")),
  rule("out-of", "\\b", "(?<v>got|get|gets|getting|run|ran|runs|running) out (?<o>the (?:taxi|car|house|room|building|water)|paper|milk|money|food|time|water|petrol|sugar|rice|bread)", "\\b", ({ v, o }) => to(`${v} out of ${o}`, "Ở đây là **out of**: get out of the car, run out of milk.")),
  rule("date-on", "\\b", "(?<p>in|at) (?<d>\\d{1,2}(?:st|nd|rd|th)? (?:january|february|march|april|may|june|july|august|september|october|november|december)|(?:january|february|march|april|may|june|july|august|september|october|november|december) \\d{1,2}(?:st|nd|rd|th)?)", "(?!\\d)\\b", ({ d }) => to(`on ${d}`, "Có **ngày** thì dùng **on**: on 20 May.")),
  rule("feel-myself", "\\b", "(?<v>feel|feels|felt) (?:myself|himself|herself)", "\\b", ({ v }) => to(v!, "“Cảm thấy” chỉ là **feel**: I feel tired.")),
  rule("arrive", "\\b", "(?<v>arrive|arrives|arrived|arriving) to", "\\b(?= (?:the|my|our|a|ha|ho|da|hue|work|school|\\w+ at)|\\b)", ({ v }) => to(`${v} in/at`, "Không nói arrive to: **arrive in** thành phố, đất nước; **arrive at** nhà ga, trường, văn phòng.")),
  rule("home", "\\b", "(?<v>go|goes|went|going|come|comes|came|coming|get|gets|got|return|returned|been|travel|travelled|move|moved|go back|went back|come back|came back) to (?<o>home|abroad|there|here)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|at|by|after|late|early|every|because|when|with|to)\\b))", ({ v, o }) => to(`${v} ${o}`, "Trước home, abroad, here, there **không có to**.")),
  rule("discuss", "\\b", "(?<v>discuss|discussed|discussing|discusses) about", "\\b", ({ v }) => to(v!, "**Discuss** đã có nghĩa “bàn về”, không thêm about.")),
  rule("married", "\\b", "(?<v>married|marry|marries) with", "\\b(?= (?:a|an|my|his|her|him|me|\\w+ (?:in|when|and))\\b)", ({ v }) => to(v === "married" ? "married (to)" : v!, "**Marry** someone, hoặc be **married to** someone, không dùng with.")),
  rule("contact", "\\b(?:can|please|to|will|you|i) ", "contact with", "\\b", () => to("contact", "Động từ **contact** đi thẳng với người: contact me.")),
  rule("explain-me", "\\b", "(?<v>explain|explained|explains|explaining) (?<o>me|him|us)", "\\b", ({ v, o }) => to(`${v} … to ${o}`, "**Explain** something **to** someone: explain the rule to me.")),
  rule("say-me", "\\b", "(?<v>say|says|said|saying) (?<o>me|him|us|them)", "\\b", ({ v, o }) => to(`${{ say: "tell", says: "tells", said: "told", saying: "telling" }[v!]} ${o}`, "**Tell** someone; **say** something. Có người nghe ngay sau thì dùng tell.")),
  rule("told-that", `(?:^|[,;] |\\b(?:and|but) )(?:i|he|she|they|we|you|(?:${MY}) (?:${FAMILY})) `, "told that", "\\b(?= (?:he|she|it|they|we|i|the|there)\\b)", () => to("said that", "Không có người nghe ngay sau thì dùng **said**: He said that…, He told me that….")),
  pairs("depend", "**Depend on**.", { "depend of": "depend on", "depends of": "depends on", "depend in": "depend on", "depends in": "depends on" }),
  pairs("interested", "“Thích, quan tâm tới” là be **interested in**.", { "interested on": "interested in", "interested about": "interested in", "interested with": "interested in", "interesting in": "interested in" }),
  pairs("good-at", "“Giỏi về” là **good at**.", { "good in english": "good at English", "good in math": "good at maths", "good in maths": "good at maths", "good in cooking": "good at cooking", "good in speaking": "good at speaking" }),
  pairs("same", "Cụm này là **the same as**, **different from**, **similar to**.", { "same with": "same as", "same like": "same as", "different with": "different from", "similar with": "similar to", "similar as": "similar to" }),
  pairs("phrase", "Cụm này nói như thế này mới đúng.", { "in the other hand": "on the other hand", "in the conclusion": "in conclusion", "as the result": "as a result", "in my opinion, i think": "in my opinion,", "according to me": "in my opinion", "thanks god": "thank God", "in nowadays": "nowadays", "with my opinion": "in my opinion", "how to say": "how do you say" }),
  pairs("medicine", "“Uống thuốc” là **take** medicine.", { "drink medicine": "take medicine", "eat medicine": "take medicine", "drink this medicine": "take this medicine", "drink the medicine": "take the medicine", "drink my medicine": "take my medicine", "drank medicine": "took medicine" }),
  rule("switch", "\\b", "(?<v>open|close|opened|closed) the (?<o>lights?|tv|television|fan|air conditioner|radio)", "\\b", ({ v, o }) => to(`${{ open: "turn on", close: "turn off", opened: "turned on", closed: "turned off" }[v!]} the ${o}`, "Đồ điện thì dùng **turn on, turn off**; open, close dùng cho cửa, sách, hộp.")),
  rule("do-make", "\\b", "(?<v>make|makes|made|making) (?<d>(?:my|your|his|her|our|their|the|some) )?(?<o>homework|housework|exercise|exercises|yoga)", "\\b", ({ v, d = "", o }) => to(`${{ make: "do", makes: "does", made: "did", making: "doing" }[v!]} ${d}${o}`, "**Do** homework, housework, exercise.")),
  rule("do-make", "\\b", "(?<v>do|does|did|doing) (?<d>a |some |many |the same |any )?(?<o>mistakes?|decisions?)", "\\b", ({ v, d = "", o }) => to(`${{ do: "make", does: "makes", did: "made", doing: "making" }[v!]} ${d}${o}`, "**Make** a mistake, make a decision.")),
  rule("everyday", "\\b", "everyday", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|because|at|in|with|to|from)\\b))", () => to("every day", "“Mỗi ngày” là hai chữ **every day**. Everyday (một chữ) đứng trước danh từ: everyday life.")),
  rule("maybe", "\\b(?:he|she|it|they|we|i|you) ", "maybe (?<v>is|are|am|will|\\w+)", "\\b", ({ v }) => (/^(?:is|are|am)$/.test(v!) ? to("may be", "“Có thể là” đặt giữa câu là **may be** (hai chữ), hoặc đưa **Maybe** lên đầu câu.") : v === "will" ? to("may", "Đưa **Maybe** lên đầu câu, hoặc dùng may, might.") : null)),
  rule("double-no", "\\b", `(?<n>don't|doesn't|didn't|can't|couldn't|haven't|hasn't|isn't|wasn't) (?<m>(?:\\w+ ){0,3})(?<x>nobody|nothing|nowhere|no one|never)`, "\\b", ({ n, m = "", x }) => to(`${n} ${m}${{ nobody: "anybody", nothing: "anything", nowhere: "anywhere", "no one": "anyone", never: "ever" }[x!]}`, "Một câu chỉ phủ định **một lần**: didn't … anybody, hoặc … nobody.")),

  // ---- a word left out ----
  rule("no-be", CLAUSE, `(?<who>i|he|she|we|they) (?<x>very|so|too|quite) (?<a>${ADJ})`, "\\b", ({ who, x, a }) => to(`${who} ${beOf(who!)}/${who === "i" || who === "he" || who === "she" ? "was" : "were"} ${x} ${a}`, NO_BE_WHY)),
  rule("no-be", CLAUSE, `(?<who>he|she|they|we|i) (?<a>${ADJ})`, END, ({ who, a }) => to(`${who} ${beOf(who!)}/${who === "i" || who === "he" || who === "she" ? "was" : "were"} ${a}`, NO_BE_WHY)),
  rule("no-it", "^", `(?<be>is|was) (?<rest>(?:very |so |too |not )?(?:${ADJ}|good|bad|nice|great|difficult|easy|hard|important|fun|a (?:nice|good|great|bad|beautiful|big|small|long)|the (?:best|most)))`, "\\b", ({ be, rest }, s) => (s.question ? null : to(`it ${be} ${rest}`, "Tiếng Anh không bỏ chủ ngữ: thêm **It** ở đầu câu."))),
  rule("not-be", "\\b", `(?<n>don't|doesn't|didn't) (?<a>${ADJ})`, END, ({ a }, s) => to(null, /^don't /.test(s.low) ? `Tính từ cần **be**: Don't be ${a}.` : `**${a}** là tính từ, đi với be chứ không đi với do: am not ${a}, isn't ${a}, wasn't ${a}.`)),
  rule("told-to", "\\b", `(?<a>(?:told|asked|want|wants|wanted|advised|invited|allowed) (?:me|him|her|us|them)) (?<v>${any(ONLY_VERBS.filter((v) => !["think", "say", "know", "see", "have", "do", "find"].includes(v)))}|call|help|clean|cook|play|work)`, "(?![\\w'-])", ({ a, v }) => to(`${a} to ${v}`, "Bảo, nhờ, muốn ai làm gì: thêm **to** trước động từ.")),
  rule("need-to", "\\b(?:i|you|we|they|he|she|don't|doesn't|didn't|really|also|still|just|people|students|must) ", `(?<a>need|needs|needed|want|wants|wanted) (?<v>${any(ONLY_VERBS.filter((v) => !["think", "say", "know", "see", "have", "do", "find", "live"].includes(v)))}|improve|practise|talk to|relax)`, "(?![\\w'-])", ({ a, v }) => to(`${a} to ${v}`, "Sau need, want là **to** + động từ.")),
  rule("find-it", "\\b", "(?<v>find|finds|found) (?<a>difficult|hard|easy|impossible|useful) to", "\\b", ({ v, a }) => to(`${v} it ${a} to`, "Thấy việc gì thế nào: find **it** difficult to do something.")),
  rule("find-it", "\\b", "(?:would|will|really) appreciate if", "\\b", (_, __, was) => to(was.replace("appreciate if", "appreciate it if"), "Cụm này cần **it**: I would appreciate **it** if you could…")),
  pairs("little-word", "Cụm này thiếu một từ nhỏ.", LEFT_OUT),
  rule("because-of", "\\b", "because (?<x>the (?:weather|rain|traffic|noise|price|bad weather|heavy rain))", "(?=\\s*(?:$|[.,;!?]))", ({ x }) => to(`because of ${x}`, "Sau **because** là cả một câu; trước danh từ dùng **because of**.")),
  rule("the-doctor", "\\b(?:go|goes|went|going|gone) ", "to (?<x>doctor|dentist|cinema|supermarket|market|gym|beach|hospital|airport|station|toilet|bathroom|kitchen|post office)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|because|to|with|on|at|every|yesterday|last|when)\\b))", ({ x }) => (x === "hospital" ? null : to(`to the ${x}`, "Nơi ai cũng biết là nơi nào thì thêm **the**: go to the doctor."))),
  rule("headache", "\\b", "(?<h>have|has|had|got) (?<x>headache|cold|high fever|sore throat|bad cold|stomach ache)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|because|so|yesterday|last|today|when|after|for)\\b))", ({ h, x }) => to(`${h} a ${x}`, "Bệnh này cần **a**: have a headache, have a cold.")),
  rule("say-to", "\\b", "(?<v>apologised|apologized|apologise|apologize) (?<o>me|him|her|us|them|you)", "\\b", ({ v, o }) => to(`${v} to ${o}`, "**Apologise to** someone **for** something.")),

  // ---- a word too many, or another one ----
  rule("tell-to", "\\b", "(?<v>tell|tells|told|ask|asks|asked) to (?<o>me|him|her|us|them)", "\\b", ({ v, o }) => to(`${v} ${o}`, "Tell, ask đi thẳng với người nghe, không có to.")),
  rule("visit-to", "\\b(?:i|we|they|he|she|and|also|then|you) ", "(?<v>visit|visits|visited) to", "\\b", ({ v }) => to(v!, "Động từ **visit** đi thẳng với nơi chốn hay người, không có to.")),
  rule("lack-of", "\\b", "(?:am|is|are|was|were) lack of", "\\b", () => to(null, "**Lack** là động từ: They lack money. Hoặc dùng There is a lack of money.")),
  rule("be-depend", "\\b", "(?<be>is|are|was|were) (?<v>depend|consist|belong)", "(?![\\w'-])", ({ be, v }) => to(be === "is" ? `${v}s` : be === "are" ? v! : `${v}ed`, "Đây là động từ, không đi với am, is, are.")),
  rule("more-short", "\\b", `more (?<a>${any(["young", "old", "tall", "cheap", "fast", "strong", "long", "short", "slow", "small", "big", "easy", "happy", "busy", "healthy", "heavy", "clean", "warm"].filter((a) => SHORT.has(a)))})`, "(?=\\s*(?:$|[.!?]))", ({ a }) => to(SHORT.get(a!)![0], "Tính từ ngắn thêm **-er**, không dùng more.")),
  rule("most-of", "\\b", "most of (?<x>people|students|young people|children|women|men|parents|companies|shops|online|vietnamese people|teenagers|workers|teachers)", "\\b", ({ x }) => to(`most ${x}`, "Nói chung chung là **most people**; chỉ dùng most of khi sau đó có the, my, them: most of the people here.")),
  rule("kinds-of", "\\b", "(?<n>many|different|all|two|three|four|some different|these|several) (?<x>kind|type|sort) of", "\\b", ({ n, x }) => to(`${n} ${x}s of`, MANY_WHY)),
  rule("suitable", "\\b", "suitable (?<p>with|to) (?<x>me|my|you|your|him|his|her|us|our|them|their|the|a|children|people|students|everyone|beginners)", "\\b", ({ x }) => to(`suitable for ${x}`, "**Suitable for**.")),
  rule("hardly", "\\b", "(?<v>work|works|worked|working|study|studies|studied|studying|learn|learned|try|tried|practise|practised) (?<x>very |so |really )?hardly", END, ({ v, x = "" }) => to(`${v} ${x}hard`, "“Chăm chỉ” là **hard**. Hardly nghĩa là “hầu như không”.")),
  rule("rain-heavy", "\\b", "(?<v>rain|rains|rained|raining) (?<x>very |so |quite )?(?<a>heavy|strong|big)", END, ({ v, x = "" }) => to(`${v} ${x}heavily`, "Sau động từ là trạng từ: rain **heavily**.")),
  rule("by-language", "\\b", "by (?<x>english|vietnamese|chinese|japanese|korean|french)", "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|with|to|because|every)\\b))", ({ x }) => to(`in ${x}`, "Bằng tiếng gì thì dùng **in**: in English.")),
  rule("on-bus", "\\b(?:am|is|are|was|were|'m|sit|sat|sitting|stand|stood|standing|sleep|slept|people|got|read|seat) ", "in the (?<x>bus|train|plane)", END, ({ x }) => to(`on the ${x}`, "Trên xe buýt, tàu, máy bay là **on** the bus, on the train.")),
  pairs("at-time", "Dịp lễ, cuối tuần dùng **at**: at Tet, at Christmas, at the weekend.", { "in tet": "at Tet", "on tet": "at Tet", "in christmas": "at Christmas", "in the weekend": "at the weekend", "in weekend": "at the weekend", "in weekends": "at weekends", "at weekend": "at the weekend", "in the weekends": "at weekends" }, "(?! (?:holiday|break|trip|market|card|party|day|eve|festival|season|time|morning))(?![\\w'-])"),
  rule("asked-order", "\\b(?:know|understand|remember|tell me|told me|ask me|asked me|asked him|asked her|wonder|wondered|wondering|see|explain) ", `(?<q>when|where|what|why|how|what time) (?<do>will|can|could|should|do|does|did|didn't|don't|doesn't) (?<who>i|you|we|they|he|she|it|(?:${MY}) \\w+)`, "\\b", ({ q, do: aux, who }) => to(/^(?:will|can|could|should|didn't|don't|doesn't)$/.test(aux!) ? `${q} ${who} ${aux}` : null, "Câu hỏi nằm trong một câu khác có trật tự như **câu thường**: I don't know when he will come.")),

  // ---- the past, told in one breath ----
  rule("past-chain", `(?:^|[,;] |\\b(?:and|but|so|then|because) )(?:i|we|they|he|she|(?:${MY}) (?:${FAMILY})) (?:then |also )?(?:${OP})(?: (?!to (?:${V})\\b|can\\b|could\\b|will\\b|would\\b|must\\b|should\\b|let\\b|made\\b|make\\b|help|did|had|that\\b|who\\b|which\\b)[\\w'-]+){1,8}? and (?:then )?`, "(?<v>go|buy|eat|see|come|meet|give|get|take|bring|sit|speak|write|sleep|have|visit|enjoy|begin|say|tell|become)", "(?= (?:to|a|an|the|my|some|many|with|him|her|them|me|us|home|lots|it|about|in|at|there)\\b)", ({ v }) => to(verb(v!).past, "Đang kể chuyện đã qua: các động từ nối nhau đều ở **quá khứ**.")),
  rule("past-when", `^when (?:i|we|they|he|she|(?:${MY}) (?:${FAMILY})) (?:${OP}|was|were|arrived|finished|opened|started|looked)\\b[^,.;]*, `, "(?<who>i|we|they|he|she) (?<v>go|goes|buy|buys|eat|eats|see|sees|come|comes|meet|meets|take|takes|live|lives|play|plays|want|wants|have|has|get|gets|do|does|stay|stays|visit|visits)", "(?! (?:been|gone|never|to say)\\b)(?![\\w'-])", ({ who, v }) => to(`${who} ${(VERBS.get(v!) ?? verb(v!)).past}`, "“When” kể việc đã qua thì cả hai vế ở **quá khứ**.")),
  pairs("i-first", "Tiếng Anh nói người khác trước, mình sau.", { "i and my friends": "my friends and I", "i and my friend": "my friend and I", "i and my family": "my family and I", "i and my wife": "my wife and I", "i and my husband": "my husband and I", "i and my sister": "my sister and I", "i and my brother": "my brother and I", "i and my mother": "my mother and I", "i and my classmates": "my classmates and I", "i and my colleagues": "my colleagues and I" }),
];

/** The past looks the same: "she put" may be right. */
const SAME_PAST = new Set(verbs.filter((v) => v.past === v.base).map((v) => v.base));

/** Capitals as in what was written; "i" is always "I", and names of days, months and languages have theirs. */
function dressed(better: string, was: string): string {
  const out = better.replace(/\bi\b(?!\.)/g, "I").replace(new RegExp(`\\b(?:${any(CAPITALS)})(?=s?\\b)`, "g"), (w) => w[0].toUpperCase() + w.slice(1));
  return /^[A-Z]/.test(was) && !/^I\b/.test(was) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

/** What is not grammar: a small "i", a name without its capital, how the sentence begins and ends. */
function capitalsIn(s: Sentence): Slip[] {
  const out: Slip[] = [];
  const add = (at: number, length: number, better: string, why: string) => out.push({ from: s.from + at, to: s.from + at + length, was: s.text.slice(at, at + length), better, why, rule: "capital" });
  if (/^[a-z]/.test(s.text)) {
    const first = /^[\w']+/.exec(s.text)![0];
    add(0, first.length, dressed(first.charAt(0).toUpperCase() + first.slice(1), "A"), "Đầu câu viết **hoa**.");
  }
  for (const m of s.low.matchAll(/\bi(?=\b(?:'(?:m|ve|ll|d)\b)?)(?![.-])/g)) if (m.index > 0 && s.text[m.index] === "i") add(m.index, 1, "I", "**I** (tôi) luôn viết hoa.");
  for (const m of s.low.matchAll(new RegExp(`\\b(?:${any(CAPITALS)})\\b`, "g"))) if (m.index > 0 && /[a-z]/.test(s.text[m.index]) && m[0] !== "tet") add(m.index, m[0].length, m[0][0].toUpperCase() + m[0].slice(1), "Tên ngày, tháng, nước, ngôn ngữ viết **hoa**.");
  return out;
}

/** Every slip of a text in the order they stand in it, no two of them about the same words. */
export function slipsIn(text: string): Slip[] {
  const found: Slip[] = [];
  const free = (from: number, end: number) => found.every((x) => end <= x.from || from >= x.to);
  const sentences = sentencesIn(cleanText(text));
  for (const s of sentences) {
    for (const r of RULES) {
      for (const m of s.low.matchAll(r.re)) {
        const at = m.index + m[1].length;
        const was = m[2];
        const slip = r.look(m.groups ?? {}, s, was);
        const [from, end] = [s.from + at, s.from + at + was.length];
        if (!slip || !free(from, end) || slip.better === was) continue;
        const as = s.text.slice(at, at + was.length);
        found.push({ from, to: end, was: as, better: slip.better === null ? null : dressed(slip.better, as), why: slip.why, rule: r.id });
      }
    }
    for (const c of capitalsIn(s)) if (free(c.from, c.to)) found.push(c);
  }
  return found.sort((a, b) => a.from - b.from);
}
