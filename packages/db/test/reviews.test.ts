import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoProject, demoSpaces } from "@saqf/engine";
import {
  cancelReview,
  claimReview,
  createProject,
  createUser,
  engineerQueue,
  parseReviewRequest,
  parseReviewSubmit,
  replaceProject,
  requestReview,
  ReviewBusy,
  reviewForEngineer,
  reviewForOwner,
  ReviewTaken,
  seedCatalog,
  submitReview,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

describe("review validation", () => {
  it("checks the request and the engineer's notes", () => {
    expect(parseReviewRequest({ message: "  اتأكد من الحمام " })).toEqual({ ok: true, value: { message: "اتأكد من الحمام" } });
    expect(parseReviewRequest({})).toEqual({ ok: true, value: { message: null } });
    expect(parseReviewRequest({ message: "x".repeat(301) }).ok).toBe(false);
    expect(parseReviewSubmit({ verdict: "ok", summary: "كويس", notes: { a: " تمام ", b: "" } })).toEqual({
      ok: true,
      value: { verdict: "ok", summary: "كويس", notes: { a: "تمام" } },
    });
    expect(parseReviewSubmit({ verdict: "meh", summary: "x" }).ok).toBe(false);
    expect(parseReviewSubmit({ verdict: "ok", summary: "  " })).toEqual({ ok: false, error: "اكتب رأيك العام في المقايسة" });
    expect(parseReviewSubmit({ verdict: "ok", summary: "x", notes: { a: "x".repeat(501) } }).ok).toBe(false);
  });
});

describe.skipIf(!TEST_URL)("engineer reviews", () => {
  let db: Db;
  let close: () => Promise<void>;
  let owner: string;
  let other: string;
  let eng: string;
  let eng2: string;
  let pid: string;
  const spaces = demoSpaces().map((s) => ({ ...s, id: randomUUID() }));

  beforeAll(async () => {
    ({ db, close } = await freshDb());
    await seedCatalog(db);
    owner = (await createUser(db, { email: "owner@example.com" })).id;
    other = (await createUser(db, { email: "other@example.com" })).id;
    eng = (await createUser(db, { email: "eng@example.com" })).id;
    eng2 = (await createUser(db, { email: "eng2@example.com" })).id;
    pid = (await createProject(db, owner, demoProject(), spaces)).id;
  });
  afterAll(() => close?.());

  it("the owner asks, and only the owner", async () => {
    expect(await reviewForOwner(db, pid, owner)).toBeNull();
    expect(await requestReview(db, pid, other, { message: null })).toBeNull();
    expect(await reviewForOwner(db, pid, other)).toBeUndefined();
    const r = await requestReview(db, pid, owner, { message: "راجع الحمام" });
    expect(r).toMatchObject({ status: "requested", message: "راجع الحمام", verdict: null, stale: false });
  });

  it("an engineer sees the request without who the owner is, takes it, and nobody else can", async () => {
    const q = await engineerQueue(db, eng);
    expect(q).toHaveLength(1);
    expect(q[0]).toMatchObject({ status: "requested", mine: false, projectName: demoProject().name, spaceCount: spaces.length });
    expect(JSON.stringify(q)).not.toMatch(/owner@|userId/);
    expect(await reviewForEngineer(db, q[0]!.id, eng)).toBeNull(); // لازم ياخده الأول
    expect(await claimReview(db, q[0]!.id, eng)).toBe(true);
    expect(await claimReview(db, q[0]!.id, eng)).toBe(true);
    await expect(claimReview(db, q[0]!.id, eng2)).rejects.toThrow(ReviewTaken);
    expect(await engineerQueue(db, eng2)).toEqual([]);
    expect(await claimReview(db, randomUUID(), eng)).toBeNull();
    await expect(cancelReview(db, pid, owner)).rejects.toThrow(ReviewBusy);
    await expect(requestReview(db, pid, owner, { message: null })).rejects.toThrow(ReviewBusy);
  });

  it("the engineer writes notes; the owner sees them, and knows when the flat changed after", async () => {
    const [item] = await engineerQueue(db, eng);
    const full = await reviewForEngineer(db, item!.id, eng);
    expect(full?.project.budget).toBe(demoProject().budget);
    expect(JSON.stringify(full)).not.toMatch(/owner@/);
    expect(await submitReview(db, item!.id, eng2, { verdict: "ok", summary: "x", notes: {} })).toBe(false);
    expect(
      await submitReview(db, item!.id, eng, {
        verdict: "changes",
        summary: "زوّد الهالك في الحمام",
        notes: { [spaces[3]!.id]: "التكسية لحد السقف", [randomUUID()]: "حيز مش موجود" },
      }),
    ).toBe(true);
    const r = await reviewForOwner(db, pid, owner);
    expect(r).toMatchObject({ status: "done", verdict: "changes", summary: "زوّد الهالك في الحمام", stale: false });
    expect(r?.notes).toEqual({ [spaces[3]!.id]: "التكسية لحد السقف" });

    await new Promise((ok) => setTimeout(ok, 5));
    await replaceProject(db, pid, owner, { project: demoProject(), spaces });
    expect((await reviewForOwner(db, pid, owner))?.stale).toBe(true);
  });

  it("asking again starts a fresh review; cancelling a waiting one removes it", async () => {
    const r = await requestReview(db, pid, owner, { message: null });
    expect(r).toMatchObject({ status: "requested", verdict: null, summary: null, notes: {} });
    expect((await engineerQueue(db, eng2))[0]?.status).toBe("requested");
    expect(await cancelReview(db, pid, other)).toBe(false);
    expect(await cancelReview(db, pid, owner)).toBe(true);
    expect(await reviewForOwner(db, pid, owner)).toBeNull();
    expect(await engineerQueue(db, eng)).toEqual([]);
  });
});
