import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  DEFAULT_VALID_DAYS,
  DEMO_CATALOG,
  DEMO_SUPPLIERS,
  demoProject,
  demoSpaces,
  savings,
  spaceTotal,
  totals,
} from "@saqf/engine";
import {
  createProject,
  createUser,
  getProject,
  loadCatalog,
  schema,
  seedCatalog,
  seedDemo,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

/*
 * الاختبارات دي محتاجة PostgreSQL حقيقي. بتمسح قاعدة البيانات اللي في TEST_DATABASE_URL وتبنيها من الأول،
 * فمتحطش فيها رابط قاعدة بيانات فيها بيانات مهمة.
 * لو المتغير مش موجود الاختبارات بتتخطى (في CI موجود دايمًا).
 */
describe.skipIf(!TEST_URL)("database", () => {
  let db: Db;
  let close: () => Promise<void>;

  beforeAll(async () => {
    ({ db, close } = await freshDb());
  });
  afterAll(() => close());

  it("creates every table", async () => {
    const { rows } = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    );
    expect(rows.map((r) => r.table_name)).toEqual([
      "catalog_items",
      "feedback",
      "login_codes",
      "prices",
      "products",
      "projects",
      "quote_requests",
      "reviews",
      "sessions",
      "space_selections",
      "spaces",
      "suppliers",
      "users",
    ]);
  });

  describe("catalog", () => {
    beforeAll(() => seedDemo(db));

    it("round-trips the demo catalog exactly", async () => {
      const { catalog, suppliers } = await loadCatalog(db, "2026-12-01");
      // نفس الكتالوج بالظبط، ومع كل سعر مدة صلاحيته (الافتراضي 30 يوم)
      const withDays = structuredClone(DEMO_CATALOG);
      for (const item of Object.values(withDays))
        for (const o of item.options) o.validDays = DEFAULT_VALID_DAYS;
      expect(catalog).toEqual(withDays);
      expect(suppliers).toEqual(DEMO_SUPPLIERS);
    });

    it("seeding twice does not duplicate anything", async () => {
      await seedDemo(db);
      const count = async (
        t:
          | typeof schema.prices
          | typeof schema.products
          | typeof schema.projects,
      ) => (await db.select({ n: sql<number>`count(*)::int` }).from(t))[0]!.n;
      expect(await count(schema.products)).toBe(81);
      expect(await count(schema.prices)).toBe(81);
      expect(await count(schema.projects)).toBe(1);
    });

    it("prices the demo flat the same as the engine (261,961)", async () => {
      const { catalog } = await loadCatalog(db, "2026-12-01");
      const t = totals(demoSpaces(), demoProject(), {}, catalog);
      expect(Math.round(t.total)).toBe(261961);
    });

    it("picks the price that was valid on the given day", async () => {
      const [product] = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.itemKey, "floorTile"));
      await db.insert(schema.prices).values({
        productId: product!.id,
        price: 999,
        validFrom: "2027-01-10",
      });
      const before = await loadCatalog(db, "2027-01-09");
      const after = await loadCatalog(db, "2027-01-10");
      const opt = (c: typeof before.catalog) =>
        c.floorTile.options.find((o) => o.tier === product!.tier)!;
      expect(opt(before.catalog)).toMatchObject({
        price: DEMO_CATALOG.floorTile.options.find(
          (o) => o.tier === product!.tier,
        )!.price,
      });
      expect(opt(after.catalog)).toMatchObject({
        price: 999,
        date: "2027-01-10",
        validDays: 30,
      });
      await db
        .delete(schema.prices)
        .where(eq(schema.prices.validFrom, "2027-01-10"));
    });

    it("refuses a day before any price existed", async () => {
      await expect(loadCatalog(db, "2020-01-01")).rejects.toThrow(
        "الكتالوج ناقص",
      );
    });

    it("rejects bad prices", async () => {
      const [product] = await db.select().from(schema.products).limit(1);
      await expect(
        db.insert(schema.prices).values({
          productId: product!.id,
          price: 0,
          validFrom: "2027-02-01",
        }),
      ).rejects.toThrow();
    });

    it("seeding a custom catalog fails clearly on an unknown supplier", async () => {
      const broken = structuredClone(DEMO_CATALOG);
      broken.plaster.options[0]!.sup = "nope";
      await expect(seedCatalog(db, broken)).rejects.toThrow(
        "المورد nope مش موجود",
      );
    });
  });

  describe("projects", () => {
    it("stores a project with its spaces and choices, and reads it back", async () => {
      const user = await createUser(db, {
        email: " Asmaa@Example.com ",
        name: "أسماء",
      });
      expect(user.email).toBe("asmaa@example.com");

      const spaces = demoSpaces();
      spaces[0]!.sel = { floorTile: "eco", wallPaint: "lux" };
      spaces[2]!.keep = true;
      const stored = await createProject(db, user.id, demoProject(), spaces);

      const read = (await getProject(db, stored.id))!;
      expect(read.userId).toBe(user.id);
      expect(read.project).toEqual(demoProject());
      expect(read.spaces.map(({ id: _id, ...rest }) => rest)).toEqual(
        spaces.map(({ id: _id, ...rest }) => rest),
      );

      // نفس الأرقام بالظبط بعد ما اتحفظت واتقرت
      const { catalog } = await loadCatalog(db, "2026-12-01");
      expect(totals(read.spaces, read.project, {}, catalog).total).toBeCloseTo(
        totals(spaces, demoProject()).total,
        6,
      );
      expect(spaceTotal(read.spaces[0]!, read.project, catalog)).toBeCloseTo(
        spaceTotal(spaces[0]!, demoProject()),
        6,
      );
      expect(savings(read.spaces, read.project, { catalog })).toEqual(
        savings(spaces, demoProject()).map((s) => ({
          ...s,
          spaceId: read.spaces.find((x) => x.name === s.spaceName)!.id,
        })),
      );
    });

    it("only shows a project to its owner", async () => {
      const owner = await createUser(db, { email: "owner@example.com" });
      const other = await createUser(db, { email: "other@example.com" });
      const p = await createProject(db, owner.id, demoProject(), demoSpaces());
      expect(await getProject(db, p.id, owner.id)).not.toBeNull();
      expect(await getProject(db, p.id, other.id)).toBeNull();
      expect(await getProject(db, "not-a-uuid", owner.id)).toBeNull();
    });

    it("returns null for a missing project and handles an empty one", async () => {
      expect(
        await getProject(db, "00000000-0000-0000-0000-000000000000"),
      ).toBeNull();
      const user = await createUser(db, {
        email: "empty@example.com",
        name: "فاضي",
      });
      const p = await createProject(db, user.id, demoProject(), []);
      expect(p.spaces).toEqual([]);
    });

    it("rejects duplicate emails", async () => {
      await expect(
        createUser(db, { email: "ASMAA@example.com", name: "تاني" }),
      ).rejects.toThrow();
    });

    it("deleting a user deletes their projects, spaces and choices", async () => {
      const [user] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, "asmaa@example.com"));
      await db.delete(schema.users).where(eq(schema.users.id, user!.id));
      const left = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.userId, user!.id));
      expect(left).toEqual([]);
      const { rows } = await db.execute<{ n: number }>(
        sql`select count(*)::int n from space_selections ss left join spaces s on s.id = ss.space_id where s.id is null`,
      );
      expect(rows[0]!.n).toBe(0);
    });

    it("rejects impossible spaces", async () => {
      const [p] = await db.select().from(schema.projects).limit(1);
      await expect(
        db.insert(schema.spaces).values({
          projectId: p!.id,
          type: "bedroom",
          name: "x",
          length: 0,
          width: 3,
        }),
      ).rejects.toThrow();
    });
  });
});
