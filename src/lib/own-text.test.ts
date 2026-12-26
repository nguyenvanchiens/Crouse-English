import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Item, PackOwn } from "./practice";
import { messageNote, aloudLabel, getOwn, isWritten, nameIn, nothingToTell, ownIn, ownSentences, parseOwn, readAloud, sentencesOf, setOwn, toldIn, wordsIn } from "./own-text";

const frames: PackOwn = {
  title: "Đôi điều về bạn",
  ask: [],
  write: {
    frames: [
      { before: "My name is", after: ".", vi: "Tên tôi là…", sample: "Minh", help: [] },
      { before: "", after: " is my friend.", vi: "… là bạn tôi.", sample: "Lan", help: [] },
      { before: "Can I have", after: ", please?", vi: "Cho tôi…", sample: "some water", help: [] },
    ],
  },
  check: ["", ""],
};
const message: PackOwn = { ...frames, write: { prompt: "Viết cho Emma.", points: ["a", "b", "c"], model: "Hi Emma! My flat is small. See you!", minWords: 6, help: [] } };

describe("the learner's own sentences", () => {
  it("are the frames with what was written in them, each beside the model; one left empty is not there", () => {
    expect(ownSentences(frames, { gaps: ["Hương", "", " tea "] })).toEqual([
      { n: 0, en: "My name is Hương.", model: "My name is Minh." },
      { n: 2, en: "Can I have tea, please?", model: "Can I have some water, please?" },
    ]);
    expect(ownSentences(frames, { gaps: ["", "Nam"] })).toEqual([{ n: 1, en: "Nam is my friend.", model: "Lan is my friend." }]);
    expect(ownSentences(frames, {})).toEqual([]);
  });

  it("a full stop typed into the gap does not stand twice, and nothing else is taken away", () => {
    expect(ownSentences(frames, { gaps: ["Mai.", "", "tea,"] }).map((s) => s.en)).toEqual(["My name is Mai.", "Can I have tea, please?"]);
    expect(ownSentences(frames, { gaps: ["", "Dr. Lan."] }).map((s) => s.en)).toEqual(["Dr. Lan. is my friend."]);
  });

  it("a message is cut into its sentences, to be read aloud one by one", () => {
    expect(sentencesOf("Hi Emma!\nMy flat is small.  It's near a park, too. \n\nSee you,\nHoa")).toEqual(["Hi Emma!", "My flat is small.", "It's near a park, too.", "See you,", "Hoa"]);
    expect(sentencesOf("  ")).toEqual([]);
    // a time or a price is not the end of a sentence
    expect(sentencesOf("The train is at 7.30. OK?")).toEqual(["The train is at 7.30.", "OK?"]);
  });

  it("count as written with every frame filled, or with words enough", () => {
    expect(isWritten(frames, { gaps: ["Minh", "Lan", "tea"] })).toBe(true);
    expect(isWritten(frames, { gaps: ["Minh", " ", "tea"] })).toBe(false);
    expect(isWritten(frames, { gaps: ["Minh"] })).toBe(false);
    expect(isWritten(message, { text: "Hi Emma! My flat is big." })).toBe(true);
    expect(isWritten(message, { text: "Hi Emma! OK." })).toBe(false);
    expect(wordsIn("Hi  Emma,\n it's me")).toBe(4);
    expect(wordsIn("")).toBe(0);
  });
});

describe("what is said aloud at the end", () => {
  const tell = (own: PackOwn, only?: number[]): Extract<Item, { kind: "tell" }> => ({ id: "tell-1", kind: "tell", own, ...(only ? { only } : {}) });
  const others: Item[] = [{ id: "tip-0", kind: "tip", tip: { title: "", points: [] } }];

  it("is every sentence written, or of these frames alone", () => {
    const written = { gaps: ["Mai", "Lan", "tea"] };
    expect(toldIn(tell(frames), written)).toEqual(["My name is Mai.", "Lan is my friend.", "Can I have tea, please?"]);
    expect(toldIn(tell(frames, [0, 2]), written)).toEqual(["My name is Mai.", "Can I have tea, please?"]);
    expect(toldIn(tell(frames, [0, 2]), { gaps: ["", "Lan", "tea"] })).toEqual(["Can I have tea, please?"]);
  });

  it("of a message, its sentences", () => {
    expect(toldIn(tell(message), { text: "Hi Emma! My flat is small." })).toEqual(["Hi Emma!", "My flat is small."]);
    expect(toldIn(tell(message), {})).toEqual([]);
  });

  it("is left out at the end of a first session in which nothing was written; the last part has the model to read", () => {
    expect(nothingToTell(tell(frames, [0, 2]), { gaps: ["", "Lan", " "] })).toBe(true);
    expect(nothingToTell(tell(frames, [0, 2]), { gaps: ["Mai"] })).toBe(false);
    expect(nothingToTell(tell(frames), {})).toBe(false);
    expect(nothingToTell(others[0], {})).toBe(false);
  });

  it("a session leaves the learner's own sentences behind, or none", () => {
    expect(ownIn([...others, tell(frames, [0, 2])], { gaps: ["Mai", "Lan"] })).toEqual(["My name is Mai."]);
    expect(ownIn([...others, tell(frames)], {})).toEqual([]);
    expect(ownIn(others, { gaps: ["Mai"] })).toEqual([]);
  });

  it("the button before it says how many there will be", () => {
    expect([1, 2, 3].map(aloudLabel)).toEqual(["Đọc to câu này", "Đọc to hai câu", "Đọc to ba câu"]);
  });
});

describe("the learner's name", () => {
  it("is what was written after My name is, without the full stop typed after it", () => {
    for (const gap of ["Mai", " Mai  ", "Mai.", "Mai ."]) expect(nameIn(frames, { gaps: [gap] }), gap).toBe("Mai");
  });

  it("stays as it was written otherwise", () => {
    expect(nameIn(frames, { gaps: ["mai"] })).toBe("mai");
    expect(nameIn(frames, { gaps: ["Nguyễn Thị Bích Ngọc"] })).toBe("Nguyễn Thị Bích Ngọc");
    expect(nameIn(frames, { gaps: ["J.R. Lan"] })).toBe("J.R. Lan");
  });

  it("is not known from an empty gap, a full stop alone, another frame or a message", () => {
    expect(nameIn(frames, {})).toBeNull();
    expect(nameIn(frames, { gaps: ["  ", "Lan"] })).toBeNull();
    expect(nameIn(frames, { gaps: ["."] })).toBeNull();
    expect(nameIn(message, { gaps: ["Mai"], text: "My name is Mai." })).toBeNull();
    const surname: PackOwn = { ...frames, write: { frames: [{ before: "My surname is", after: ".", vi: "Họ của tôi là…", sample: "Tran", help: [] }] } };
    expect(nameIn(surname, { gaps: ["Tran"] })).toBeNull();
  });

  it("is found wherever its frame stands among the others", () => {
    const later: PackOwn = { ...frames, write: { frames: [{ before: "I'm from", after: ".", vi: "", sample: "Hue", help: [] }, { before: "My name is", after: ".", vi: "", sample: "Minh", help: [] }] } };
    expect(nameIn(later, { gaps: ["Hue", "Mai"] })).toBe("Mai");
  });
});

describe("a sentence read aloud", () => {
  const missed = (sentence: string, heard: string) => readAloud(sentence, heard).filter((w) => !w.matched).map((w) => w.word);

  it("shows its own words, and which of them were heard", () => {
    expect(readAloud("I have a big family.", "i have a pig family")).toEqual([
      { word: "I", matched: true },
      { word: "have", matched: true },
      { word: "a", matched: true },
      { word: "big", matched: false },
      { word: "family.", matched: true },
    ]);
  });

  it("a Vietnamese name is heard with its marks or without them, and shown as it was written", () => {
    expect(readAloud("I'm Đức.", "I'm Duc")).toEqual([{ word: "I'm", matched: true }, { word: "Đức.", matched: true }]);
    expect(missed("My name is Nguyễn Thị Bích Ngọc.", "my name is Nguyen Thi Bich Ngoc")).toEqual([]);
    expect(missed("I'm from Đà Nẵng.", "I'm from Da Nang")).toEqual([]);
    expect(missed("I'm from Huế.", "I'm from Huế")).toEqual([]);
    expect(missed("I'm from Huế.", "I'm from hell")).toEqual(["Huế."]);
  });

  it("figures are heard as they are said, however the browser writes them", () => {
    expect(missed("I have 2 sisters.", "I have two sisters")).toEqual([]);
    expect(missed("I have 2 sisters.", "I have 2 sisters")).toEqual([]);
    expect(missed("I'm 45, and my son is 20.", "I'm forty five and my son is 20")).toEqual([]);
    expect(missed("My phone number is 0912 334 567.", "my phone number is 0912334567")).toEqual([]);
    expect(missed("My phone number is 0912 334 567.", "my phone number is 0912 334 561")).toEqual(["567."]);
    expect(missed("I get up at 6:30.", "I get up at 6:30")).toEqual([]);
    expect(missed("I get up at 6.30.", "I get up at six thirty")).toEqual([]);
    expect(missed("I start at 7:00.", "I start at 7:00")).toEqual([]);
    expect(missed("I have 3 brothers.", "I have two brothers")).toEqual(["3"]);
  });
});

describe("the text is kept on the device", () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal("window", { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
  });

  it("each lesson its own", () => {
    setOwn("a/one", { gaps: ["Minh"] });
    setOwn("a/two", { text: "Hi!" });
    setOwn("a/one", { gaps: ["Minh", "Lan"] });
    expect(getOwn("a/one")).toEqual({ gaps: ["Minh", "Lan"] });
    expect(getOwn("a/two")).toEqual({ text: "Hi!" });
    expect(getOwn("a/three")).toEqual({});
  });

  it("whatever else is stored there is not taken for it", () => {
    expect(parseOwn(null)).toEqual({});
    expect(parseOwn("[1]")).toEqual({});
    expect(parseOwn("{")).toEqual({});
    expect(parseOwn(JSON.stringify({ a: { gaps: ["x", 3], text: 5 }, b: 1, c: { text: "ok" } }))).toEqual({ a: { gaps: ["x", ""] }, c: { text: "ok" } });
  });

  it("without a place to keep it, it lasts for the visit and nothing breaks", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("no");
        },
        setItem: () => {
          throw new Error("no");
        },
      },
    });
    expect(() => setOwn("a/one", { text: "Hi" })).not.toThrow();
    expect(getOwn("a/zero")).toEqual({});
  });
});

describe("what is said of a message beside the model", () => {
  it("nothing written, too short by so many words, or long enough", () => {
    expect(messageNote("", 40)).toBe("Bạn chưa viết câu nào. Đọc bài mẫu, rồi viết thử nhé.");
    expect(messageNote("My name is Lan. I live in Hue.", 40)).toBe("Bài của bạn mới có 8/40 từ. Đọc bài mẫu, rồi viết thêm cho đủ ý nhé.");
    expect(messageNote("one two three", 3)).toBe("Thấy chỗ nào cần sửa thì sửa luôn. Bài của bạn không cần giống bài mẫu.");
  });
});
