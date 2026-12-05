import { describe, expect, it } from "vitest";
import {
  geometry, itemsFor, priceItem, savings, spaceTotal, totals, usableBudget, TIERS,
  type BuildingStatus, type Quotes, type Space, type Tier,
} from "../src";
import { prototypeEngine, prototypeSeed, type PrototypeState } from "./prototype";

/*
 * مقارنة محرك سقف بمحرك الـ prototype الأصلي على نسخ كتير من الشقة التجريبية.
 * أي اختلاف هنا معناه إن حسبة اتغيرت عن الـ prototype.
 */

const STATUSES: BuildingStatus[] = ["brick", "plastered"];
const HEIGHTS = [2.6, 3, 3.35];

/** يختار مستويات مختلفة لبعض البنود، بنمط ثابت */
function mixSelections(S: PrototypeState) {
  S.spaces.forEach((sp: Space, i: number) =>
    itemsFor(sp, S.project).forEach((item, k) => {
      if ((i + k) % 2) sp.sel[item.key] = TIERS[(i * 2 + k) % 3] as Tier;
    }),
  );
}

const QUOTES: Quotes = {
  s1: { status: "ok", est: 1, offer: 90000, days: 7 },
  s2: { status: "wait" },
  s4: { status: "ok", est: 1, offer: 20000, days: 5 },
};

interface Variant {
  label: string;
  state: PrototypeState;
}

function variants(): Variant[] {
  const out: Variant[] = [];
  for (const status of STATUSES)
    for (const height of HEIGHTS)
      for (const level of TIERS)
        for (const reserve of [true, false])
          for (const mode of ["default", "mixed", "quotes", "unprotected"] as const) {
            const S = prototypeSeed();
            Object.assign(S.project, { status, height, level, reserve });
            if (mode !== "default") mixSelections(S);
            if (mode === "quotes") S.quotes = structuredClone(QUOTES);
            if (mode === "unprotected") S.spaces.forEach((sp: Space) => (sp.keep = false));
            out.push({ label: `${status} ${height}m ${level} reserve=${reserve} ${mode}`, state: S });
          }
  return out;
}

const ALL = variants();

describe(`prototype parity (${ALL.length} variations)`, () => {
  it.each(ALL)("$label", ({ state: S }) => {
    const p = prototypeEngine(S);

    for (const sp of S.spaces as Space[]) {
      // الأبعاد
      const ga = p.geometry(sp);
      const gb = geometry(sp, S.project.height);
      for (const k of ["H", "A", "P", "doorA", "winA", "wallsNet"] as const) expect(gb[k]).toBeCloseTo(ga[k], 9);

      // البنود
      const ia = p.itemsFor(sp);
      const ib = itemsFor(sp, S.project);
      expect(ib).toEqual(ia.map((i) => ({ key: i.key, net: expect.closeTo(i.net, 9), basis: i.basis })));

      // التسعير بالاختيار الحالي وبكل مستوى
      for (const item of ib)
        for (const tier of [undefined, ...TIERS]) {
          const a = p.priceItem(sp, item, tier);
          const b = priceItem(sp, item, S.project.level, { tier });
          expect(b.opt.name).toBe(a.opt.name);
          expect(b.packs).toBe(a.packs);
          expect(b.purchase).toBeCloseTo(a.purchase, 9);
          expect(b.total).toBeCloseTo(a.total, 6);
        }

      expect(spaceTotal(sp, S.project)).toBeCloseTo(p.spaceTotal(sp), 6);
    }

    // الإجماليات
    const ta = p.totals();
    const tb = totals(S.spaces, S.project, S.quotes);
    for (const k of ["material", "labor", "transport", "quoteAdj", "total"] as const) expect(tb[k]).toBeCloseTo(ta[k], 6);
    expect(Object.keys(tb.bySup).sort()).toEqual(Object.keys(ta.bySup).sort());
    for (const [k, v] of Object.entries(ta.bySup as Record<string, { items: number; material: number }>)) {
      expect(tb.bySup[k]?.items).toBe(v.items);
      expect(tb.bySup[k]?.material).toBeCloseTo(v.material, 6);
    }
    expect(usableBudget(S.project)).toBeCloseTo(p.usable(), 6);

    // البدائل
    const sa = p.savings();
    const sb = savings(S.spaces, S.project);
    expect(sb.map((s) => [s.spaceId, s.key, s.to, s.from, s.toName])).toEqual(
      sa.map((s) => [s.sp.id, s.key, s.to, s.from, s.toName]),
    );
    sb.forEach((s, i) => expect(s.save).toBeCloseTo(sa[i].save, 6));
  });
});
