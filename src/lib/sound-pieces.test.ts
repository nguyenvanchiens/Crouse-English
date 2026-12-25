import { describe, expect, it } from "vitest";
import { soundPieces } from "./sound-pieces";

describe("a sound written between slashes, which no line may cut in two", () => {
  it("is a piece of its own, and the text stays as it was", () => {
    expect(soundPieces("Từ nào có đuôi -ed đọc là /ɪd/?")).toEqual(["Từ nào có đuôi -ed đọc là ", "/ɪd/", "?"]);
    expect(soundPieces("/laɪt/ là từ nào, hay /ˈkʌmf.tə.bəl/")).toEqual(["", "/laɪt/", " là từ nào, hay ", "/ˈkʌmf.tə.bəl/", ""]);
  });
  it("is not made of other slashes", () => {
    for (const text of ["Điền a/an vào chỗ trống", "một / hai / ba", "Bạn học 24/7?", ""]) expect(soundPieces(text)).toEqual([text]);
  });
});
