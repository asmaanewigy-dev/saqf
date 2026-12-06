import { describe, expect, it } from "vitest";
import { itemsFor, stairSteps, type Item, type ItemKey } from "./items";
import { storeyName, type Project, type Space } from "./types";

const brick: Pick<Project, "height" | "status"> = { height: 3, status: "brick" };
const plastered: Pick<Project, "height" | "status"> = { height: 3, status: "plastered" };

const space = (over: Partial<Space>): Space => ({
  id: "x",
  type: "bedroom",
  name: "حيز",
  L: 4,
  W: 3.5,
  doors: 1,
  windows: 1,
  sel: {},
  keep: false,
  ...over,
});

const keys = (items: Item[]) => items.map((i) => i.key);
const net = (items: Item[], key: ItemKey) => items.find((i) => i.key === key)?.net;

describe("itemsFor", () => {
  it("lists the items of a bedroom in a brick flat", () => {
    // غرفة النوم الرئيسية في الشقة التجريبية: 4 × 3.5
    const items = itemsFor(space({ type: "bedroom" }), brick);
    expect(keys(items)).toEqual(["plaster", "floorTile", "skirting", "wallPaint", "ceiling", "elecPoint"]);
    expect(net(items, "floorTile")).toBeCloseTo(14);
    expect(net(items, "skirting")).toBeCloseTo(14.1); // 15 − 0.9
    expect(net(items, "wallPaint")).toBeCloseTo(41.31); // 15 × 3 − 1.89 − 1.8
    expect(net(items, "plaster")).toBeCloseTo(55.31); // الحوائط + السقف
    expect(net(items, "elecPoint")).toBe(7); // ⌈14 / 4⌉ + 3
  });

  it("skips plaster when the flat is already plastered", () => {
    const items = itemsFor(space({ type: "bedroom" }), plastered);
    expect(keys(items)).not.toContain("plaster");
  });

  it("gives the reception one more electrical point base than a bedroom", () => {
    const s = { L: 6.5, W: 4.5, windows: 2 };
    expect(net(itemsFor(space({ ...s, type: "reception" }), brick), "elecPoint")).toBe(12); // ⌈29.25 / 4⌉ + 4
    expect(net(itemsFor(space({ ...s, type: "bedroom" }), brick), "elecPoint")).toBe(11);
  });

  it("gives the corridor a fixed 3 electrical points", () => {
    const items = itemsFor(space({ type: "corridor", L: 4, W: 1.2, doors: 0, windows: 0 }), brick);
    expect(net(items, "elecPoint")).toBe(3);
    expect(net(items, "skirting")).toBeCloseTo(10.4); // مفيش أبواب تتخصم
  });

  it("lists waterproofing, tiling and sanitary ware for a bathroom", () => {
    // حمام 2.4 × 1.8
    const items = itemsFor(space({ type: "bath", L: 2.4, W: 1.8 }), brick);
    expect(keys(items)).toEqual([
      "plaster", "waterproof", "bathFloor", "wallTile", "ceiling",
      "elecPoint", "plumbPoint", "toilet", "basin", "shower",
    ]);
    expect(net(items, "waterproof")).toBeCloseTo(6.84); // 4.32 + 8.4 × 0.3
    expect(net(items, "wallTile")).toBeCloseTo(19.59); // 8.4 × 2.6 − 1.89 − 0.36
    expect(net(items, "toilet")).toBe(1);
    expect(keys(items)).not.toContain("wallPaint");
  });

  it("caps bathroom wall tiling at the ceiling height when the ceiling is low", () => {
    const items = itemsFor(space({ type: "bath", L: 2, W: 2, doors: 0, windows: 0 }), { height: 2.5, status: "plastered" });
    expect(net(items, "wallTile")).toBeCloseTo(20); // 8 × 2.5 بدل 2.6
    expect(items.find((i) => i.key === "wallTile")?.basis).toContain("2.5");
  });

  it("splits kitchen walls between backsplash tiles and paint", () => {
    // مطبخ 3.2 × 2.6
    const items = itemsFor(space({ type: "kitchen", L: 3.2, W: 2.6 }), brick);
    expect(net(items, "wallTile")).toBeCloseTo(5.22); // 11.6 × 0.5 × 0.9
    expect(net(items, "wallPaint")).toBeCloseTo(25.89); // 34.8 − 1.89 − 1.8 − 5.22
    expect(net(items, "elecPoint")).toBe(8); // ⌈8.32 / 2⌉ + 3
    expect(net(items, "plumbPoint")).toBe(3);
  });

  it("only floors and lights the balcony, with no plaster", () => {
    const items = itemsFor(space({ type: "balcony", L: 3, W: 1.2, windows: 0 }), brick);
    expect(keys(items)).toEqual(["floorTile", "elecPoint"]);
    expect(net(items, "floorTile")).toBeCloseTo(3.6);
  });

  it("drops items whose quantity is zero", () => {
    // حيز فتحاته أكبر من حوائطه: الدهان صفر، وعرض الأبواب أكبر من المحيط فالوزرة صفر
    const items = itemsFor(space({ L: 1, W: 1, doors: 5, windows: 3 }), { height: 2.4, status: "plastered" });
    expect(keys(items)).not.toContain("wallPaint");
    expect(keys(items)).not.toContain("skirting"); // 4 − 5 × 0.9 < 0
    expect(keys(items)).toContain("floorTile");
  });
});

describe("villa spaces (#31)", () => {
  const map = (items: Item[]) => Object.fromEntries(items.map((i) => [i.key, i.net])) as Partial<Record<ItemKey, number>>;

  it("stairs: steps from the floor height, a landing, a handrail and the stairwell walls", () => {
    // 3 م + 20 سم بلاطة ÷ 17 سم = 18.8 → 19 درجة
    expect(stairSteps(3)).toBe(19);
    expect(stairSteps(3.2)).toBe(20);
    expect(stairSteps(0.17 * 10 - 0.2)).toBe(10);
    const m = map(itemsFor(space({ type: "stairs", L: 1.2, W: 5, doors: 0, windows: 1 }), brick));
    expect(m.stairTread).toBeCloseTo(19 * 1.2);
    expect(m.floorTile).toBeCloseTo(2.4 * 1.2);
    expect(m.handrail).toBeCloseTo(19 * 0.35);
    const walls = 2 * (2.4 + 5) * 3 - 1.5 * 1.2;
    expect(m.wallPaint).toBeCloseTo(walls);
    expect(m.ceiling).toBeCloseTo(2.4 * 5);
    expect(m.plaster).toBeCloseTo(walls + 2.4 * 5);
    expect(m.elecPoint).toBe(2);
    expect(map(itemsFor(space({ type: "stairs", L: 1.2, W: 5 }), plastered)).plaster).toBeUndefined();
  });

  it("facade: width × height minus the openings", () => {
    const m = map(itemsFor(space({ type: "facade", L: 12, W: 9, doors: 1, windows: 6 }), brick));
    const face = 12 * 9 - 0.9 * 2.1 - 6 * 1.5 * 1.2;
    expect(m.facadeFinish).toBeCloseTo(face);
    expect(m.plaster).toBeCloseTo(face);
    expect(m.elecPoint).toBe(3);
    expect(m.wallPaint).toBeUndefined();
  });

  it("roof: insulation turned up the parapet, tiles, and the parapet's inner face", () => {
    const m = map(itemsFor(space({ type: "roof", L: 12, W: 10, doors: 1, windows: 0 }), brick));
    expect(m.roofInsulation).toBeCloseTo(120 + 44 * 0.3);
    expect(m.roofTile).toBeCloseTo(120);
    expect(m.facadeFinish).toBeCloseTo(44);
    expect(m.plaster).toBeUndefined();
  });

  it("names the floors", () => {
    expect(storeyName(-1)).toBe("البدروم");
    expect(storeyName(0)).toBe("الدور الأرضي");
    expect(storeyName(2)).toBe("الدور التاني");
  });
});

describe("shops and offices (#32)", () => {
  const map = (items: Item[]) => Object.fromEntries(items.map((i) => [i.key, i.net])) as Partial<Record<ItemKey, number>>;

  it("shop: suspended ceiling and a spot every 2 m²", () => {
    const m = map(itemsFor(space({ type: "shop", L: 9, W: 6, doors: 1, windows: 0 }), { height: 4, status: "plastered" }));
    expect(m.suspendedCeiling).toBeCloseTo(54);
    expect(m.commercialLight).toBe(27);
    expect(m.elecPoint).toBe(Math.ceil(54 / 5) + 2);
    expect(m.ceiling).toBeUndefined();
    expect(m.plaster).toBeUndefined();
    expect(m.wallPaint).toBeCloseTo(30 * 4 - 0.9 * 2.1);
  });

  it("office: a panel every 3 m², and plaster when it's brick", () => {
    const m = map(itemsFor(space({ type: "office", L: 4, W: 3, doors: 1, windows: 1 }), brick));
    expect(m.commercialLight).toBe(4);
    expect(m.plaster).toBeGreaterThan(0);
    expect(m.elecPoint).toBe(5);
  });

  it("storefront: glass minus the doors, a door set each, and a shutter over the whole opening", () => {
    const m = map(itemsFor(space({ type: "storefront", L: 6, W: 3.5, doors: 1, windows: 0 }), brick));
    expect(m.glassFacade).toBeCloseTo(21 - 2.4);
    expect(m.glassDoor).toBe(1);
    expect(m.shutter).toBeCloseTo(21);
    expect(m.plaster).toBeUndefined();
    expect(map(itemsFor(space({ type: "storefront", L: 6, W: 3.5, doors: 0 }), brick)).glassDoor).toBeUndefined();
  });
});

describe("extra items the user opts into (#33)", () => {
  const map = (items: Item[]) => Object.fromEntries(items.map((i) => [i.key, i.net])) as Partial<Record<ItemKey, number>>;
  const all = { ...brick, extras: ["openings", "ac", "kitchen"] as const };

  it("are left out unless chosen", () => {
    const m = map(itemsFor(space({ type: "bedroom" }), brick));
    expect(m.interiorDoor).toBeUndefined();
    expect(m.acUnit).toBeUndefined();
    expect(map(itemsFor(space({ type: "kitchen" }), { ...brick, extras: ["ac"] })).kitchenCabinet).toBeUndefined();
  });

  it("doors, windows and an AC unit for every 20 m²", () => {
    const m = map(itemsFor(space({ type: "reception", L: 6.5, W: 4.5, doors: 1, windows: 2 }), { ...all, extras: [...all.extras] }));
    expect(m.interiorDoor).toBe(1);
    expect(m.aluWindow).toBeCloseTo(2 * 1.5 * 1.2);
    expect(m.acUnit).toBe(2);
    const bath = map(itemsFor(space({ type: "bath", L: 2, W: 1.5, doors: 1, windows: 1 }), { ...all, extras: [...all.extras] }));
    expect(bath.aluWindow).toBeCloseTo(0.36);
    expect(bath.acUnit).toBeUndefined();
  });

  it("the balcony door is aluminium, and the kitchen gets cabinets on half its perimeter", () => {
    const balcony = map(itemsFor(space({ type: "balcony", L: 3, W: 1.2, doors: 1, windows: 0 }), { ...all, extras: [...all.extras] }));
    expect(balcony.interiorDoor).toBeUndefined();
    expect(balcony.aluWindow).toBeCloseTo(0.9 * 2.1);
    const kitchen = map(itemsFor(space({ type: "kitchen", L: 3.2, W: 2.6 }), { ...all, extras: [...all.extras] }));
    expect(kitchen.kitchenCabinet).toBeCloseTo(11.6 * 0.5);
    expect(kitchen.acUnit).toBeUndefined();
  });

  it("facades don't count the windows twice", () => {
    expect(map(itemsFor(space({ type: "facade", L: 12, W: 7, windows: 6 }), { ...all, extras: [...all.extras] })).aluWindow).toBeUndefined();
  });
});
