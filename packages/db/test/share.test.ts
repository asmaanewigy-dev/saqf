import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoProject, demoSpaces } from "@saqf/engine";
import {
  createProject,
  createUser,
  duplicateProject,
  isShareToken,
  replyToQuote,
  quoteRequestsForSupplier,
  requestQuotes,
  schema,
  seedCatalog,
  sharedProject,
  shareProject,
  shareStatus,
  unshareProject,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

describe.skipIf(!TEST_URL)("share links", () => {
  let db: Db;
  let close: () => Promise<void>;
  let owner: string;
  let other: string;
  let pid: string;

  beforeAll(async () => {
    ({ db, close } = await freshDb());
    await seedCatalog(db);
    owner = (await createUser(db, { email: "owner@example.com" })).id;
    other = (await createUser(db, { email: "other@example.com" })).id;
    pid = (await createProject(db, owner, demoProject(), demoSpaces())).id;
  });
  afterAll(() => close?.());

  it("only the owner can share, and sharing twice keeps the same link", async () => {
    expect(await shareStatus(db, pid, owner)).toBeNull();
    expect(await shareProject(db, pid, other)).toBeNull();
    expect(await shareStatus(db, pid, other)).toBeUndefined();
    const t = await shareProject(db, pid, owner);
    expect(t && isShareToken(t)).toBe(true);
    expect(await shareProject(db, pid, owner)).toBe(t);
    expect(await shareStatus(db, pid, owner)).toBe(t);
  });

  it("shows the flat without the owner's budget", async () => {
    const t = (await shareProject(db, pid, owner))!;
    const s = await sharedProject(db, t);
    expect(s?.project).toEqual({
      name: demoProject().name,
      floor: demoProject().floor,
      height: demoProject().height,
      status: demoProject().status,
      level: demoProject().level,
      kind: "flat",
      extras: [],
    });
    expect(JSON.stringify(s)).not.toMatch(/budget|owner@|userId/);
    expect(s?.spaces).toHaveLength(demoSpaces().length);
    expect(await sharedProject(db, "x".repeat(22))).toBeNull();
    expect(await sharedProject(db, "../etc")).toBeNull();
  });

  it("includes the supplier offers", async () => {
    const t = (await shareProject(db, pid, owner))!;
    await requestQuotes(db, pid, owner, ["s1"]);
    const s1 = (await db.select().from(schema.suppliers).where(eq(schema.suppliers.code, "s1")))[0]!.id;
    const [req] = await quoteRequestsForSupplier(db, s1);
    await replyToQuote(db, s1, req!.id, { offer: 1000, validDays: 7, note: null });
    const s = await sharedProject(db, t);
    expect(s?.quotes.map((q) => [q.supplier.code, q.reply?.offer])).toEqual([["s1", 1000]]);
  });

  it("a copy is not shared, and stopping kills the old link for good", async () => {
    const copy = await duplicateProject(db, pid, owner);
    expect(await shareStatus(db, copy!.id, owner)).toBeNull();
    const t = (await shareProject(db, pid, owner))!;
    expect(await unshareProject(db, pid, other)).toBe(false);
    expect(await unshareProject(db, pid, owner)).toBe(true);
    expect(await sharedProject(db, t)).toBeNull();
    const t2 = await shareProject(db, pid, owner);
    expect(t2).not.toBe(t);
    expect(await sharedProject(db, t)).toBeNull();
  });
});
