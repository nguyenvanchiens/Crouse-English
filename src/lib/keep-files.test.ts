import { afterEach, describe, expect, it, vi } from "vitest";
import { keepFiles } from "./keep-files";

describe("files kept for a day without a network", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A page whose service worker is there already, or comes later. */
  const pageWith = (worker: { controller: object | null } | undefined) => {
    const asked: string[] = [];
    const arrives: (() => void)[] = [];
    vi.stubGlobal("navigator", worker ? { serviceWorker: { ...worker, addEventListener: (_: string, f: () => void) => arrives.push(f) } } : {});
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      throw new Error("no network");
    });
    return { asked, arrive: () => arrives.forEach((f) => f()) };
  };

  it("asks for each once more, through the worker that keeps them", () => {
    const { asked } = pageWith({ controller: {} });
    keepFiles(["/a.webp", null, "/b.webp", "/a.webp"]);
    expect(asked).toEqual(["/a.webp", "/b.webp"]);
  });

  it("waits, on a first visit, for the worker to be there: a file asked for before is kept by nobody", () => {
    const { asked, arrive } = pageWith({ controller: null });
    keepFiles(["/a.webp"]);
    expect(asked).toEqual([]);
    arrive();
    expect(asked).toEqual(["/a.webp"]);
  });

  it("asks for nothing in a browser that keeps nothing", () => {
    const { asked } = pageWith(undefined);
    keepFiles(["/a.webp"]);
    expect(asked).toEqual([]);
  });
});
