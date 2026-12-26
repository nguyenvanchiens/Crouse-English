import { describe, expect, it } from "vitest";
import { glossText } from "./gloss";

const words = [
  { w: "city", vi: "thành phố" },
  { w: "child", vi: "đứa trẻ" },
  { w: "bus", vi: "xe buýt" },
  { w: "hi", vi: "chào" },
  { w: "work", vi: "làm việc" },
  { w: "study", vi: "học" },
  { w: "new", vi: "mới" },
  { w: "get up", vi: "thức dậy" },
  { w: "live", vi: "sống" },
  { w: "swim", vi: "bơi" },
  { w: "go", vi: "đi" },
  { w: "friend", vi: "bạn bè" },
];
const tapped = (text: string, glossary: { word: string; meaning: string }[] = []) => glossText([text], glossary, words)[0].flatMap((p) => (p.vi ? [[p.t, p.vi, ...(p.w ? [p.w] : [])]] : []));

describe("a text whose words can be tapped", () => {
  it("keeps every letter of the text", () => {
    const text = ["“Hi!” I'm Lan — I live in a big city.", "My friends' house: 12 km away."];
    expect(glossText(text, [], words).map((p) => p.map((x) => x.t).join(""))).toEqual(text);
  });

  it("knows a word in its other forms, and says which word it is", () => {
    expect(tapped("The cities and the children work, she studies, swimming.")).toEqual([
      ["cities", "thành phố", "city"],
      ["children", "đứa trẻ", "child"],
      ["work", "làm việc"],
      ["studies", "học", "study"],
      ["swimming", "bơi", "swim"],
    ]);
    expect(tapped("My friend's bus. He is living there. We went.")).toEqual([
      ["friend's", "bạn bè", "friend"],
      ["bus", "xe buýt"],
      ["living", "sống", "live"],
      ["went", "đi", "go"],
    ]);
  });

  it("says nothing of a do that only helps to ask", () => {
    expect(glossText(["Do you work? She doesn't do that."], [], [...words, { w: "do", vi: "làm" }])[0].flatMap((p) => (p.vi ? [p.t] : []))).toEqual(["work"]);
  });

  it("knows the past forms that no rule gives", () => {
    const more = [["say", "nói"], ["hear", "nghe"], ["teach", "dạy"], ["find", "tìm thấy"], ["show", "cho xem"], ["see", "nhìn thấy"], ["eat", "ăn"], ["send", "gửi"], ["do", "làm"], ["choose", "chọn"], ["run", "chạy"]].map(([w, vi]) => ({ w, vi }));
    expect(glossText(["She said he heard, taught, found, has shown, seen, eaten, sent and done it; I chose, we ran."], [], more)[0].flatMap((p) => (p.vi ? [p.w] : []))).toEqual(
      ["say", "hear", "teach", "find", "show", "see", "eat", "send", "do", "choose", "run"],
    );
  });

  it("says nothing of a name that looks like words of the course", () => {
    const named = [{ w: "dong van", vi: "" }, { w: "van", vi: "xe tải nhỏ" }, { w: "dong", vi: "đồng" }, { w: "long thinks", vi: "" }, { w: "long", vi: "dài" }];
    const [pieces] = glossText(["We rode to Dong Van. The van cost 100 million dong."], [], named);
    expect(pieces.filter((p) => p.vi === "")).toEqual([]);
    expect(pieces.flatMap((p) => (p.vi ? [[p.t, p.vi]] : []))).toEqual([["van", "xe tải nhỏ"], ["dong", "đồng"]]);
    expect(pieces.map((p) => p.t).join("")).toBe("We rode to Dong Van. The van cost 100 million dong.");
  });

  it("does not take a short word for a form of another", () => {
    expect(tapped("This is his news.")).toEqual([]);
  });

  it("does not take \"I've got\" for a form of get", () => {
    const pieces = glossText(["I've got a bus ticket."], [], [...words, { w: "get", vi: "đến (nơi nào đó)" }]);
    expect(pieces[0].flatMap((p) => (p.vi ? [p.t] : []))).toEqual(["bus"]);
  });

  it("marks the words of the text's own glossary: those a learner is likely not to know", () => {
    const [pieces] = glossText(["We live near the rivers, in a big city."], [{ word: "river", meaning: "con sông" }, { word: "big city", meaning: "thành phố lớn" }], words);
    expect(pieces.filter((p) => p.vi).map((p) => [p.t, p.hard === true])).toEqual([["live", false], ["rivers", true], ["big city", true]]);
  });

  it("takes several words together before one alone, and the text's own glossary before the course", () => {
    expect(tapped("I get up early.")).toEqual([["get up", "thức dậy"]]);
    expect(tapped("Get up! The new city.", [{ word: "new city", meaning: "khu đô thị mới" }, { word: "early", meaning: "sớm" }])).toEqual([
      ["Get up", "thức dậy"],
      ["new city", "khu đô thị mới"],
    ]);
  });
});

it("leaves an e-mail address whole, whatever words it is made of", () => {
  const text = "Write to hoa@mail.com. The mail comes on Monday.";
  expect(glossText([text], [], [{ w: "mail", vi: "thư" }])[0]).toEqual([{ t: "Write to hoa@mail.com. The " }, { t: "mail", vi: "thư" }, { t: " comes on Monday." }]);
});
