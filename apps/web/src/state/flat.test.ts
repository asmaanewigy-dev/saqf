import { describe, expect, it } from "vitest";
import { demoFlat, loadFlat, newFlat, saveFlat, STORAGE_KEY } from "./flat";

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    m,
  };
};

describe("flat storage", () => {
  it("saves and loads the same flat", () => {
    const s = memory();
    const flat = demoFlat();
    saveFlat(s, flat);
    expect(loadFlat(s)).toEqual(flat);
  });

  it("returns null when nothing is saved", () => {
    expect(loadFlat(memory())).toBeNull();
    expect(loadFlat(undefined)).toBeNull();
  });

  it("returns null for broken data instead of crashing", () => {
    const s = memory();
    s.m.set(STORAGE_KEY, "{not json");
    expect(loadFlat(s)).toBeNull();
    s.m.set(STORAGE_KEY, JSON.stringify({ project: null }));
    expect(loadFlat(s)).toBeNull();
  });

  it("fills in missing quotes from older saves", () => {
    const s = memory();
    const { project, spaces } = demoFlat();
    s.m.set(STORAGE_KEY, JSON.stringify({ project, spaces }));
    expect(loadFlat(s)?.quotes).toEqual({});
  });

  it("does not throw when storage is full or blocked", () => {
    const blocked = {
      setItem: () => {
        throw new Error("QuotaExceeded");
      },
    };
    expect(() => saveFlat(blocked, newFlat())).not.toThrow();
  });

  it("starts a new flat empty", () => {
    expect(newFlat().spaces).toEqual([]);
  });
});

describe("space ids", () => {
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      m,
    };
  };

  it("the demo flat uses UUIDs the server accepts", () => {
    expect(demoFlat().spaces.every((s) => /^[0-9a-f-]{36}$/.test(s.id))).toBe(
      true,
    );
  });

  it("upgrades old ids like a1 and marks the flat to be saved", () => {
    const s = memory();
    const old = demoFlat();
    old.spaces[0]!.id = "a1";
    delete old.dirty;
    saveFlat(s, old);
    const loaded = loadFlat(s)!;
    expect(loaded.spaces[0]!.id).not.toBe("a1");
    expect(loaded.spaces[1]!.id).toBe(old.spaces[1]!.id);
    expect(loaded.dirty).toBe(true);
  });

  it("keeps the server id and dirty flag", () => {
    const s = memory();
    saveFlat(s, { ...demoFlat(), serverId: "p1", dirty: false });
    const loaded = loadFlat(s)!;
    expect(loaded.serverId).toBe("p1");
    expect(loaded.dirty).toBeUndefined();
  });
});
