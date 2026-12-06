import { describe, expect, it } from "vitest";
import { demoFlat } from "@saqf/shared/flat";
import { STORAGE_KEY } from "@saqf/shared/flat";
import { readFlat, readJson, writeFlat, type AsyncStore } from "./storage";

const memory = () => {
  const m = new Map<string, string>();
  const store: AsyncStore = {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
  return { store, m };
};

describe("mobile storage", () => {
  it("saves and reads the same flat", async () => {
    const { store } = memory();
    const flat = demoFlat("villa");
    await writeFlat(store, flat);
    expect(await readFlat(store)).toEqual(flat);
  });

  it("returns null when nothing is saved or the data is broken", async () => {
    const { store, m } = memory();
    expect(await readFlat(store)).toBeNull();
    m.set(STORAGE_KEY, "{not json");
    expect(await readFlat(store)).toBeNull();
  });

  it("removes the flat when cleared", async () => {
    const { store, m } = memory();
    await writeFlat(store, demoFlat());
    await writeFlat(store, null);
    expect(m.has(STORAGE_KEY)).toBe(false);
  });

  it("survives a failing store", async () => {
    const broken: AsyncStore = {
      getItem: () => Promise.reject(new Error("x")),
      setItem: () => Promise.reject(new Error("x")),
      removeItem: () => Promise.reject(new Error("x")),
    };
    expect(await readFlat(broken)).toBeNull();
    await expect(writeFlat(broken, demoFlat())).resolves.toBeUndefined();
  });

  it("reads JSON only when it is valid", async () => {
    const { store, m } = memory();
    const isNum = (v: unknown): v is number => typeof v === "number";
    m.set("k", "5");
    expect(await readJson(store, "k", isNum)).toBe(5);
    m.set("k", '"x"');
    expect(await readJson(store, "k", isNum)).toBeNull();
  });
});
