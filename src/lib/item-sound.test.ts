import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "./practice";

const here = new Map<string, string>();
const arrive = new Map<string, (url: string | null) => void>();
const coming = new Map<string, Promise<string | null>>();
const played: string[] = [];
vi.mock("./sound", () => ({
  clipReady: (src: string) => here.get(src) ?? null,
  // asked for twice, it is fetched once
  loadClip: ({ src }: { src: string }) => {
    const one = coming.get(src) ?? new Promise<string | null>((done) => arrive.set(src, done));
    coming.set(src, one);
    return one;
  },
  playClip: (url: string) => void played.push(url),
  speak: (text: string) => void played.push(`voice: ${text}`),
}));

const { forgetSound, sayItem } = await import("../components/practice/item-sound");

const said = (src: string): Item => ({
  id: src,
  kind: "exercise",
  key: src,
  of: "reply",
  exercise: { kind: "listen-choose", id: src, audioText: `Said ${src}`, options: ["a", "b"], answer: 0 },
  sound: { src, bytes: 1, from: 0, to: 1 },
});
const silentDevice = { tts: false, british: false };
/** The recording comes in, whole. */
const comes = async (src: string) => {
  here.set(src, `blob:${src}`);
  arrive.get(src)!(`blob:${src}`);
  await Promise.resolve();
  await Promise.resolve();
};

describe("a recording that comes late, on a device without a voice", () => {
  beforeEach(() => {
    here.clear();
    arrive.clear();
    coming.clear();
    played.length = 0;
  });

  it("plays when it is here, once, however often it was asked for", async () => {
    sayItem(said("one"), silentDevice);
    sayItem(said("one"), silentDevice);
    expect(played).toEqual([]);
    await comes("one");
    expect(played).toEqual(["blob:one"]);
  });

  it("does not play over a later question", async () => {
    sayItem(said("one"), silentDevice);
    const late = arrive.get("one")!;
    sayItem({ id: "p", kind: "pairs", pairs: [] } as unknown as Item, silentDevice);
    here.set("one", "blob:one");
    late("blob:one");
    await Promise.resolve();
    await Promise.resolve();
    expect(played).toEqual([]);
  });

  it("nor for who cannot listen now, or has left", async () => {
    sayItem(said("one"), silentDevice);
    forgetSound();
    await comes("one");
    expect(played).toEqual([]);
  });

  it("where the device has a voice, that one speaks meanwhile", async () => {
    sayItem(said("one"), { tts: true, british: false });
    expect(played).toEqual(["voice: Said one"]);
  });
});
