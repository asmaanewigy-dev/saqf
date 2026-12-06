import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/*
 * جداول سقف.
 *
 * فيه نوعين من البيانات:
 * 1. الكتالوج (عام لكل المستخدمين): الموردين، البنود، المنتجات، الأسعار.
 * 2. بيانات المستخدم: المستخدمين، المشاريع (الشقق)، الأحياز، واختيارات المنتجات في كل حيز.
 *
 * الفلوس بتتخزن numeric (مش float) عشان الحسابات تفضل مظبوطة بالقرش.
 */

// ---------- القيم الثابتة (enums) — نفس اللي في المحرك ----------

export const tierEnum = pgEnum("tier", ["eco", "mid", "lux"]);
export const spaceTypeEnum = pgEnum("space_type", [
  "reception",
  "bedroom",
  "bath",
  "kitchen",
  "corridor",
  "balcony",
]);
export const buildingStatusEnum = pgEnum("building_status", [
  "brick",
  "plastered",
]);
export const unitEnum = pgEnum("unit", ["م²", "م ط", "نقطة", "عدد", "طقم"]);

const money = (name: string) =>
  numeric(name, { precision: 12, scale: 2, mode: "number" });
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------- الكتالوج ----------

/** موردين الخامات */
export const suppliers = pgTable("suppliers", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** كود قصير ثابت بيستخدمه المحرك (زي s1) */
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  /** المنطقة في الإسكندرية */
  area: text("area").notNull(),
  phone: text("phone"),
  createdAt: createdAt(),
});

/** بنود المقايسة (محارة، أرضيات، دهان...) */
export const catalogItems = pgTable(
  "catalog_items",
  {
    /** مفتاح البند في المحرك (زي floorTile) */
    key: text("key").primaryKey(),
    name: text("name").notNull(),
    unit: unitEnum("unit").notNull(),
    /** سعر المصنعية للوحدة على الكمية الصافية */
    labor: money("labor").notNull(),
    /** نسبة الهالك: 0.1 = 10٪ */
    waste: numeric("waste", { precision: 5, scale: 4, mode: "number" })
      .notNull()
      .default(0),
    /** الكمية في وحدة البيع (مثلاً 1.44 م² في الكرتونة) */
    packSize: numeric("pack_size", { precision: 8, scale: 3, mode: "number" }),
    packName: text("pack_name"),
    /** مجموعة البند في المقايسة */
    groupName: text("group_name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    check("catalog_items_labor_check", sql`${t.labor} >= 0`),
    check("catalog_items_waste_check", sql`${t.waste} >= 0 and ${t.waste} < 1`),
    check(
      "catalog_items_pack_check",
      sql`${t.packSize} is null or ${t.packSize} > 0`,
    ),
  ],
);

/** المنتجات: منتج لكل بند في كل مستوى تشطيب، من مورد معين */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemKey: text("item_key")
      .notNull()
      .references(() => catalogItems.key, { onUpdate: "cascade" }),
    tier: tierEnum("tier").notNull(),
    name: text("name").notNull(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    /** شكل البلاط في الواجهة */
    swatchColor: text("swatch_color"),
    swatchSize: text("swatch_size"),
    createdAt: createdAt(),
  },
  // حاليًا المحرك بيتعامل مع منتج واحد لكل مستوى في البند
  (t) => [uniqueIndex("products_item_tier_idx").on(t.itemKey, t.tier)],
);

/**
 * أسعار المنتجات بالتاريخ. السعر مش بيتمسح لما يتغير: بنضيف سعر جديد بتاريخ جديد،
 * فنقدر نعرف سعر أي منتج في أي يوم، وإمتى السعر يبقى قديم.
 */
export const prices = pgTable(
  "prices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** سعر الوحدة بالجنيه (خامات بس) */
    price: money("price").notNull(),
    /** من إمتى السعر ده ساري */
    validFrom: date("valid_from", { mode: "string" }).notNull(),
    /** صالح لكام يوم من تاريخه */
    validDays: smallint("valid_days").notNull().default(30),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("prices_product_date_idx").on(t.productId, t.validFrom),
    check("prices_price_check", sql`${t.price} > 0`),
    check("prices_valid_days_check", sql`${t.validDays} > 0`),
  ],
);

// ---------- بيانات المستخدم ----------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

/** مشروع = شقة واحدة للمستخدم */
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    floor: text("floor").notNull().default(""),
    /** ارتفاع السقف بالمتر */
    height: numeric("height", {
      precision: 4,
      scale: 2,
      mode: "number",
    }).notNull(),
    status: buildingStatusEnum("status").notNull(),
    level: tierEnum("level").notNull(),
    /** سقف الميزانية بالجنيه */
    budget: integer("budget").notNull(),
    reserve: boolean("reserve").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("projects_user_idx").on(t.userId),
    check("projects_height_check", sql`${t.height} > 0`),
    check("projects_budget_check", sql`${t.budget} >= 0`),
  ],
);

/** الأحياز (الغرف) جوه المشروع */
export const spaces = pgTable(
  "spaces",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    type: spaceTypeEnum("type").notNull(),
    name: text("name").notNull(),
    /** الطول والعرض بالمتر */
    length: numeric("length", {
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),
    width: numeric("width", {
      precision: 5,
      scale: 2,
      mode: "number",
    }).notNull(),
    doors: smallint("doors").notNull().default(0),
    windows: smallint("windows").notNull().default(0),
    /** حيز محمي من اقتراحات التوفير */
    keep: boolean("keep").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("spaces_project_idx").on(t.projectId),
    check("spaces_size_check", sql`${t.length} > 0 and ${t.width} > 0`),
    check("spaces_openings_check", sql`${t.doors} >= 0 and ${t.windows} >= 0`),
  ],
);

/** لو المستخدم غيّر مستوى بند في حيز عن الافتراضي */
export const spaceSelections = pgTable(
  "space_selections",
  {
    spaceId: uuid("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    itemKey: text("item_key")
      .notNull()
      .references(() => catalogItems.key, { onUpdate: "cascade" }),
    tier: tierEnum("tier").notNull(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.itemKey] })],
);
