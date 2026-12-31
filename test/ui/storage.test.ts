import { describe, expect, it } from "vitest";
import { loadBest, saveBest, type Store } from "../../src/ui/storage.ts";

const memory = (start: Record<string, string> = {}): Store => {
  const data = new Map(Object.entries(start));
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
};

const broken: Store = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("full");
  },
};

describe("best scores", () => {
  it("are kept per course", () => {
    const store = memory();
    saveBest(store, "redrock", 1200);
    expect(loadBest(store, ["saltpan", "redrock"])).toEqual({ saltpan: 0, redrock: 1200 });
  });

  it("carry over the old single score to Saltpan Sprint", () => {
    const store = memory({ "buggy-racer-2027:best": "500" });
    expect(loadBest(store, ["saltpan", "redrock"])).toEqual({ saltpan: 500, redrock: 0 });
  });

  it("survive nonsense and blocked storage", () => {
    expect(loadBest(memory({ "buggy-racer-2027:best:a": "x" }), ["a"])).toEqual({ a: 0 });
    expect(loadBest(broken, ["a"])).toEqual({ a: 0 });
    expect(loadBest(undefined, ["a"])).toEqual({ a: 0 });
    expect(() => saveBest(broken, "a", 1)).not.toThrow();
  });
});
