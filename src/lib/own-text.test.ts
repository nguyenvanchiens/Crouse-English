import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PackOwn } from "./practice";
import { getOwn, isWritten, ownSentences, parseOwn, readAloud, sentencesOf, setOwn, wordsIn } from "./own-text";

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
