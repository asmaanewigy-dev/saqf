import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  addFeedback,
  createUser,
  FEEDBACK_PER_HOUR,
  FeedbackLimit,
  feedbackSummary,
  listFeedback,
  parseFeedback,
  parseFeedbackUpdate,
  updateFeedback,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

describe("feedback validation", () => {
  it("accepts a message with an optional rating and contact", () => {
    expect(parseFeedback({ message: "  مفيد جدًا ", rating: 5, contact: " 0100 ", page: "/flat" })).toEqual({
      ok: true,
      value: { source: "web", rating: 5, message: "مفيد جدًا", contact: "0100", page: "/flat" },
    });
    expect(parseFeedback({ source: "mobile", message: "حلو" })).toEqual({
      ok: true,
      value: { source: "mobile", rating: null, message: "حلو", contact: null, page: null },
    });
  });
  it("refuses bad input", () => {
    expect(parseFeedback({ message: "x" }).ok).toBe(false);
    expect(parseFeedback({ message: "x".repeat(1001) }).ok).toBe(false);
    expect(parseFeedback({ message: "تمام", rating: 6 }).ok).toBe(false);
    expect(parseFeedback({ message: "تمام", rating: 2.5 }).ok).toBe(false);
    expect(parseFeedback({ message: "تمام", source: "fax" }).ok).toBe(false);
    expect(parseFeedback({ message: "تمام", contact: "x".repeat(101) }).ok).toBe(false);
  });
  it("checks the admin update", () => {
    expect(parseFeedbackUpdate({ status: "done", adminNote: " تاسك #40 " })).toEqual({ ok: true, value: { status: "done", adminNote: "تاسك #40" } });
    expect(parseFeedbackUpdate({ adminNote: "" })).toEqual({ ok: true, value: { adminNote: null } });
    expect(parseFeedbackUpdate({}).ok).toBe(false);
    expect(parseFeedbackUpdate({ status: "maybe" }).ok).toBe(false);
  });
  it("summarises", () => {
    expect(feedbackSummary([])).toEqual({ total: 0, open: 0, average: null });
    expect(
      feedbackSummary([
        { rating: 5, status: "new" },
        { rating: 4, status: "done" },
        { rating: null, status: "new" },
      ]),
    ).toEqual({ total: 3, open: 2, average: 4.5 });
  });
});

describe.skipIf(!TEST_URL)("feedback storage", () => {
  let db: Db;
  let close: () => Promise<void>;
  let user: string;

  beforeAll(async () => {
    ({ db, close } = await freshDb());
    user = (await createUser(db, { email: "tester@example.com" })).id;
  });
  afterAll(() => close?.());

  it("stores feedback with and without an account, newest first, without who sent it", async () => {
    await addFeedback(db, null, { source: "mobile", rating: 3, message: "الأسعار مش واضحة", contact: null, page: "/budget" });
    await addFeedback(db, user, { source: "web", rating: 5, message: "مفيد", contact: "01012345678", page: "/flat" });
    const list = await listFeedback(db);
    expect(list.map((f) => f.message)).toEqual(["مفيد", "الأسعار مش واضحة"]);
    expect(list[0]).toMatchObject({ signedIn: true, contact: "01012345678", status: "new" });
    expect(list[1]).toMatchObject({ signedIn: false, source: "mobile" });
    expect(JSON.stringify(list)).not.toContain("tester@example.com");
    expect(JSON.stringify(list)).not.toContain(user);
  });

  it("the admin marks it done with a note, and can filter", async () => {
    const [first] = await listFeedback(db);
    const done = await updateFeedback(db, first!.id, { status: "done", adminNote: "تاسك #40" });
    expect(done).toMatchObject({ status: "done", adminNote: "تاسك #40" });
    expect((await listFeedback(db, "new")).map((f) => f.message)).toEqual(["الأسعار مش واضحة"]);
    expect(await updateFeedback(db, "nope", { status: "done" })).toBeNull();
    expect(await updateFeedback(db, "00000000-0000-4000-8000-000000000000", { status: "done" })).toBeNull();
  });

  it("limits how much one account can send in an hour", async () => {
    const other = (await createUser(db, { email: "spam@example.com" })).id;
    const input = { source: "web" as const, rating: null, message: "تجربة", contact: null, page: null };
    for (let i = 0; i < FEEDBACK_PER_HOUR.user; i++) await addFeedback(db, other, input);
    await expect(addFeedback(db, other, input)).rejects.toBeInstanceOf(FeedbackLimit);
    // بعد ساعة يقدر يبعت تاني، وحساب تاني مش متأثر
    await expect(addFeedback(db, other, input, new Date(Date.now() + 3_700_000))).resolves.toBeTruthy();
    await expect(addFeedback(db, user, input)).resolves.toBeTruthy();
  });
});
