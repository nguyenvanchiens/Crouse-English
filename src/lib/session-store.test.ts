import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Item, Outcome } from "./practice";
import { BUNCH_SESSION, clearSession, loadSession, saveSession, sessionKey, type SessionNow } from "./session-store";

const q = (n: number): Item => ({ id: `meaning-${n}`, kind: "meaning", word: { w: "a", ipa: "", vi: "b" }, key: "k", options: ["b"], answer: 0 });
const out = (n: number): Outcome => ({ item: q(n), ok: true, retry: false });
const now = (over: Partial<SessionNow> = {}): SessionNow => ({ queue: [q(0), q(1), q(2)], index: 1, answer: null, graded: null, outcomes: [out(0)], resolved: 1, combo: 1, seconds: 40, marks: [], heard: [], ...over });

describe("a session left in the middle", () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal("window", { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } });
  });

  it("is there for the rest of the day, for the same lesson and the same part", () => {
    const key = sessionKey({ course: "a1", lesson: "one" }, "talk");
    saveSession(key, "2026-12-24", now({ marks: ["heard:talk"], heard: [0, 1] }));
    expect(loadSession(key, "2026-12-24")).toEqual(now({ marks: ["heard:talk"], heard: [0, 1] }));
    expect(loadSession(key, "2026-12-25")).toBeNull();
    expect(loadSession(sessionKey({ course: "a1", lesson: "one" }, "hear"), "2026-12-24")).toBeNull();
    expect(loadSession(sessionKey({ course: "a1", lesson: "one" }, null), "2026-12-24")).toBeNull();
    expect(loadSession(sessionKey(null, null), "2026-12-24")).toBeNull();
  });

  it("goes on with the question after one that was checked; the last one is shown checked", () => {
    const key = sessionKey(null, null);
    saveSession(key, "2026-12-24", now({ answer: { kind: "choice", index: 0 }, graded: { ok: true, answer: "b" }, outcomes: [out(0), out(1)], resolved: 2 }));
    expect(loadSession(key, "2026-12-24")).toMatchObject({ index: 2, answer: null, graded: null, resolved: 2 });
    saveSession(key, "2026-12-24", now({ index: 2, answer: { kind: "choice", index: 0 }, graded: { ok: true, answer: "b" }, outcomes: [out(0), out(1), out(2)], resolved: 3 }));
    expect(loadSession(key, "2026-12-24")).toMatchObject({ index: 2, answer: { kind: "choice", index: 0 }, graded: { ok: true } });
  });

  it("keeps no answer that was not checked: its tiles or its text are not on the screen when it opens again", () => {
    const key = sessionKey(null, null);
    saveSession(key, "2026-12-24", now({ answer: { kind: "tiles", words: ["she's"] } }));
    expect(loadSession(key, "2026-12-24")).toMatchObject({ index: 1, answer: null, graded: null });
  });

  it("of new words is opened again with the words it was chosen for, and not without them", () => {
    const bunch = { topics: ["a1/gia-dinh"], fresh: ["a1/uncle"], known: ["a1/baby"] };
    saveSession(BUNCH_SESSION, "2026-12-24", now({ bunch }));
    expect(loadSession(BUNCH_SESSION, "2026-12-24")?.bunch).toEqual(bunch);
    saveSession(BUNCH_SESSION, "2026-12-24", now());
    expect(loadSession(BUNCH_SESSION, "2026-12-24")).toBeNull();
    saveSession(BUNCH_SESSION, "2026-12-24", now({ bunch: { ...bunch, known: [3] } as never }));
    expect(loadSession(BUNCH_SESSION, "2026-12-24")).toBeNull();
  });

  it("is not worth keeping before its first answer", () => {
    const key = sessionKey(null, null);
    saveSession(key, "2026-12-24", now({ index: 0, outcomes: [], resolved: 0 }));
    expect(loadSession(key, "2026-12-24")).toBeNull();
  });

  it("is gone once it is over", () => {
    const key = sessionKey(null, null);
    saveSession(key, "2026-12-24", now());
    clearSession();
    expect(loadSession(key, "2026-12-24")).toBeNull();
  });

  it("is not opened when what is stored is something else", () => {
    const key = sessionKey(null, null);
    for (const raw of ["", "{", "[]", '{"v":1}', JSON.stringify({ v: 1, key, day: "2026-12-24", now: { queue: [], index: 0 } }), JSON.stringify({ v: 1, key, day: "2026-12-24", now: { ...now(), index: 9 } }), JSON.stringify({ v: 9, key, day: "2026-12-24", now: now() })]) {
      kept.set("ce:session:v1", raw);
      expect(loadSession(key, "2026-12-24"), raw.slice(0, 40)).toBeNull();
    }
  });
});
