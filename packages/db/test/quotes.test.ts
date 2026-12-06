import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoProject, demoSpaces, supplierRequests, totals } from "@saqf/engine";
import {
  createProject,
  createUser,
  deleteProject,
  listQuotes,
  loadCatalog,
  NothingToQuote,
  parseQuoteReply,
  parseQuoteRequest,
  quoteRef,
  quoteRequestsForSupplier,
  replaceProject,
  replyToQuote,
  requestQuotes,
  schema,
  seedCatalog,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

describe("quote request validation", () => {
  it("needs a list of supplier codes", () => {
    expect(parseQuoteRequest({ suppliers: ["s1", "s2", "s1"] })).toEqual({ ok: true, value: ["s1", "s2"] });
    expect(parseQuoteRequest({ suppliers: [] })).toEqual({ ok: false, error: "اختار مورد واحد على الأقل" });
    expect(parseQuoteRequest(null).ok).toBe(false);
    expect(parseQuoteRequest({ suppliers: [1] }).ok).toBe(false);
    expect(parseQuoteRequest({ suppliers: Array.from({ length: 21 }, (_, i) => `s${i}`) }).ok).toBe(false);
  });
  it("checks the supplier's reply", () => {
    expect(parseQuoteReply({ offer: 70000.456, validDays: 7, note: "  شامل النقل " })).toEqual({
      ok: true,
      value: { offer: 70000.46, validDays: 7, note: "شامل النقل" },
    });
    expect(parseQuoteReply({ offer: 70000, validDays: 7, note: "" })).toEqual({
      ok: true,
      value: { offer: 70000, validDays: 7, note: null },
    });
    expect(parseQuoteReply({ offer: 0, validDays: 7 }).ok).toBe(false);
    expect(parseQuoteReply({ offer: "70000", validDays: 7 }).ok).toBe(false);
    expect(parseQuoteReply({ offer: 70000, validDays: 0 }).ok).toBe(false);
    expect(parseQuoteReply({ offer: 70000, validDays: 91 }).ok).toBe(false);
    expect(parseQuoteReply({ offer: 70000, validDays: 2.5 }).ok).toBe(false);
    expect(parseQuoteReply({ offer: 70000, validDays: 7, note: "x".repeat(301) }).ok).toBe(false);
    expect(parseQuoteReply(null).ok).toBe(false);
  });
  it("makes a short reference", () => {
    expect(quoteRef("3f2a9c1e-0000-0000-0000-000000000000")).toBe("3F2A9C");
  });
});

describe.skipIf(!TEST_URL)("quote requests", () => {
  let db: Db;
  let close: () => Promise<void>;
  let owner: string;
  let other: string;
  let projectId: string;
  const ON = "2026-12-01";

  beforeAll(async () => {
    ({ db, close } = await freshDb());
    await seedCatalog(db);
    owner = (await createUser(db, { email: "owner@example.com" })).id;
    other = (await createUser(db, { email: "other@example.com" })).id;
    projectId = (await createProject(db, owner, demoProject(), demoSpaces())).id;
  });
  afterAll(() => close());

  const supplierId = async (code: string) =>
    (await db.select().from(schema.suppliers).where(eq(schema.suppliers.code, code)))[0]!.id;

  it("sends each supplier only its own items, with the estimate kept for the owner", async () => {
    const list = (await requestQuotes(db, projectId, owner, ["s1", "s4"], ON))!;
    expect(list.map((q) => [q.supplier.code, q.status]).sort()).toEqual([
      ["s1", "wait"],
      ["s4", "wait"],
    ]);
    const { catalog } = await loadCatalog(db, ON);
    const expected = supplierRequests(demoSpaces(), demoProject(), catalog);
    const s1 = list.find((q) => q.supplier.code === "s1")!;
    expect(s1.items).toBe(expected.s1!.lines.length);
    expect(s1.lines).toEqual(expected.s1!.lines);
    expect(s1.est).toBeCloseTo(totals(demoSpaces(), demoProject(), {}, catalog).bySup.s1!.material, 1);

    const inbox = await quoteRequestsForSupplier(db, await supplierId("s1"));
    expect(inbox.length).toBe(1);
    expect(inbox[0]!.lines).toEqual(expected.s1!.lines);
    // المورد مبيشوفش التقدير ولا الشقة ولا صاحبها
    expect(Object.keys(inbox[0]!).sort()).toEqual(["id", "lines", "ref", "reply", "sentAt", "status"]);
    expect(await quoteRequestsForSupplier(db, await supplierId("s2"))).toEqual([]);
  });

  it("re-sending updates the same request with the new quantities", async () => {
    const before = (await quoteRequestsForSupplier(db, await supplierId("s1")))[0]!;
    const stored = (await listQuotes(db, projectId, owner))!;
    const spaces = demoSpaces().map((s) => ({ ...s, L: s.L + 1 }));
    const p = await replaceProject(db, projectId, owner, { project: demoProject(), spaces });
    expect(p).not.toBeNull();
    await requestQuotes(db, projectId, owner, ["s1"], ON);
    const after = await quoteRequestsForSupplier(db, await supplierId("s1"));
    expect(after.length).toBe(1);
    expect(after[0]!.id).toBe(before.id);
    const q = (l: typeof before) => l.lines.find((x) => x.key === "floorTile")!.quantity;
    expect(q(after[0]!)).toBeGreaterThan(q(before));
    expect((await listQuotes(db, projectId, owner))!.length).toBe(stored.length);
  });

  it("the supplier replies with a confirmed offer, and only to its own requests", async () => {
    const s1 = await supplierId("s1");
    const req = (await quoteRequestsForSupplier(db, s1))[0]!;
    expect(req.reply).toBeNull();
    const other = await supplierId("s4");
    expect(await replyToQuote(db, other, req.id, { offer: 1, validDays: 7, note: null })).toBeNull();
    expect(await replyToQuote(db, s1, "nope", { offer: 1, validDays: 7, note: null })).toBeNull();

    const done = (await replyToQuote(db, s1, req.id, { offer: 70000, validDays: 7, note: "شامل النقل" }))!;
    expect(done.status).toBe("ok");
    expect(done.reply).toMatchObject({ offer: 70000, validDays: 7, note: "شامل النقل" });

    const mine = (await listQuotes(db, projectId, owner))!.find((q) => q.supplier.code === "s1")!;
    expect(mine.status).toBe("ok");
    expect(mine.reply).toMatchObject({ offer: 70000, validDays: 7, note: "شامل النقل" });
    expect(mine.reply!.repliedAt).toBe(done.reply!.repliedAt);
    // الطلب التاني لسه مستني
    expect((await listQuotes(db, projectId, owner))!.find((q) => q.supplier.code === "s4")!.reply).toBeNull();

    // يعدّل رده
    const again = (await replyToQuote(db, s1, req.id, { offer: 68000, validDays: 10, note: null }))!;
    expect(again.reply).toMatchObject({ offer: 68000, validDays: 10, note: null });
  });

  it("re-sending after a reply clears the old offer", async () => {
    await requestQuotes(db, projectId, owner, ["s1"], ON);
    const q = (await listQuotes(db, projectId, owner))!.find((x) => x.supplier.code === "s1")!;
    expect(q.status).toBe("wait");
    expect(q.reply).toBeNull();
  });

  it("the database refuses a half reply", async () => {
    const s1 = await supplierId("s1");
    const req = (await quoteRequestsForSupplier(db, s1))[0]!;
    await expect(
      db.update(schema.quoteRequests).set({ status: "ok" }).where(eq(schema.quoteRequests.id, req.id)),
    ).rejects.toThrow();
  });

  it("refuses suppliers with no items in the flat, and other people's flats", async () => {
    await expect(requestQuotes(db, projectId, owner, ["nope"], ON)).rejects.toBeInstanceOf(NothingToQuote);
    const empty = (await createProject(db, owner, demoProject(), [])).id;
    await expect(requestQuotes(db, empty, owner, ["s1"], ON)).rejects.toBeInstanceOf(NothingToQuote);
    expect(await requestQuotes(db, projectId, other, ["s1"], ON)).toBeNull();
    expect(await listQuotes(db, projectId, other)).toBeNull();
    expect(await listQuotes(db, "not-a-uuid", owner)).toBeNull();
  });

  it("deleting the flat deletes its requests", async () => {
    const sup = await supplierId("s4");
    expect((await quoteRequestsForSupplier(db, sup)).length).toBe(1);
    await deleteProject(db, projectId, owner);
    expect(await quoteRequestsForSupplier(db, sup)).toEqual([]);
  });
});
