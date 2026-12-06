import { describe, expect, it } from "vitest";
import { demoProject, demoSpaces, supplierRequests, totals } from "@saqf/engine";
import type { QuoteItem } from "@/state/sync";
import { activeQuotes, compareOffer, quoteState, replyKey, sameLines, unseenReplies } from "./quotes";

const reqs = supplierRequests(demoSpaces(), demoProject());
const NOW = new Date("2026-12-06T12:00:00Z");

const quote = (code: string, reply: QuoteItem["reply"] = null): QuoteItem => ({
  id: `id-${code}`,
  supplier: { code, name: code, area: "" },
  status: reply ? "ok" : "wait",
  items: reqs[code]!.lines.length,
  est: reqs[code]!.est,
  sentAt: "2026-12-05T10:00:00Z",
  lines: reqs[code]!.lines,
  reply,
});
const offer = (n: number, days = 7, at = "2026-12-05T12:00:00Z") => ({ offer: n, validDays: days, note: null, repliedAt: at });

describe("quotes", () => {
  it("knows the state of each quote", () => {
    expect(quoteState(quote("s1"), reqs.s1, NOW)).toBe("wait");
    expect(quoteState(quote("s1", offer(70000)), reqs.s1, NOW)).toBe("active");
    expect(quoteState(quote("s1", offer(70000, 1, "2026-12-01T00:00:00Z")), reqs.s1, NOW)).toBe("expired");
    // الشقة اتغيرت: كميات تانية
    const bigger = supplierRequests(demoSpaces().map((s) => ({ ...s, L: s.L + 1 })), demoProject());
    expect(quoteState(quote("s1", offer(70000)), bigger.s1, NOW)).toBe("changed");
    expect(quoteState(quote("s1", offer(70000)), undefined, NOW)).toBe("changed");
  });

  it("compares lines regardless of order", () => {
    const l = reqs.s1!.lines;
    expect(sameLines(l, [...l].reverse())).toBe(true);
    expect(sameLines(l, l.slice(1))).toBe(false);
  });

  it("only active offers change the total, by the difference from the estimate", () => {
    const est = reqs.s1!.est;
    const list = [quote("s1", offer(est - 5000)), quote("s4"), quote("s5", offer(1, 1, "2026-11-01T00:00:00Z"))];
    const q = activeQuotes(list, reqs, NOW);
    expect(Object.keys(q)).toEqual(["s1"]);
    const base = totals(demoSpaces(), demoProject()).total;
    expect(totals(demoSpaces(), demoProject(), q).total).toBeCloseTo(base - 5000, 6);
  });

  it("compares an offer with the estimate", () => {
    expect(compareOffer({ est: 100000, reply: offer(96500) })).toEqual({ diff: -3500, pct: -3.5 });
    expect(compareOffer({ est: 100000, reply: offer(102800) })).toEqual({ diff: 2800, pct: 2.8 });
    expect(compareOffer({ est: 100000, reply: null })).toBeNull();
  });

  it("tracks unseen replies, and an edited reply counts as new", () => {
    const a = quote("s1", offer(70000));
    const b = quote("s4");
    expect(unseenReplies([a, b], new Set()).map((q) => q.id)).toEqual(["id-s1"]);
    const seen = new Set([replyKey(a)!]);
    expect(unseenReplies([a, b], seen)).toEqual([]);
    const edited = { ...a, reply: offer(69000, 7, "2026-12-06T09:00:00Z") };
    expect(unseenReplies([edited], seen).length).toBe(1);
  });
});
