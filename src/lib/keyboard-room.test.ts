import { describe, expect, it } from "vitest";
import { roomOver } from "./keyboard-room";

/** A phone of 360x740 with its keyboard open over the page. */
const open = { page: 740, seen: 430, top: 0, scale: 1, writing: true };

describe("the room over a phone's keyboard", () => {
  it("is what is seen of the page, wherever the browser has moved it to", () => {
    expect(roomOver(open)).toEqual({ height: 430, top: 0 });
    expect(roomOver({ ...open, seen: 430.4, top: 96.7 })).toEqual({ height: 430, top: 97 });
  });

  it("the page keeps its height without a keyboard: nothing is written, or only the address bar comes and goes", () => {
    expect(roomOver({ ...open, writing: false })).toBeNull();
    expect(roomOver({ ...open, seen: 740 })).toBeNull();
    expect(roomOver({ ...open, seen: 684 })).toBeNull();
  });

  it("a browser that makes the page itself smaller needs no help", () => {
    expect(roomOver({ ...open, page: 430 })).toBeNull();
  });

  it("a page made larger with two fingers is left alone", () => {
    expect(roomOver({ ...open, scale: 1.6 })).toBeNull();
  });
});
