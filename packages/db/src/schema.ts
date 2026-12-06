import { sql } from "drizzle-orm";
import type { QuoteLine } from "@saqf/engine";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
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
  "stairs",
  "facade",
  "roof",
  "shop",
  "office",
  "storefront",
]);
export const projectKindEnum = pgEnum("project_kind", ["flat", "villa", "commercial"]);
export const buildingStatusEnum = pgEnum("building_status", [
  "brick",
  "plastered",
]);
export const unitEnum = pgEnum("unit", ["م²", "م ط", "نقطة", "عدد", "طقم"]);
/** حالة طلب عرض السعر: مستني رد المورد، أو المورد رد بعرض مؤكد (تاسك #28) */
export const quoteStatusEnum = pgEnum("quote_status", ["wait", "ok"]);
export const reviewStatusEnum = pgEnum("review_status", ["requested", "in_review", "done"]);
export const reviewVerdictEnum = pgEnum("review_verdict", ["ok", "changes"]);
export const feedbackSourceEnum = pgEnum("feedback_source", ["web", "mobile"]);
export const feedbackStatusEnum = pgEnum("feedback_status", ["new", "done"]);
/** مين سجّل السعر: البيانات الأولى، أو المدير، أو المورد نفسه */
export const priceSourceEnum = pgEnum("price_source", [
  "seed",
  "admin",
  "supplier",
]);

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
  /**
   * حساب المورد: إيميل أو موبايل (بنفس شكل تسجيل الدخول).
   * اللي يدخل بيه يقدر يحدّث أسعار المورد ده بس.
   */
  login: text("login").unique(),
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
    /** المورد بيقول إنه متوفر دلوقتي */
    available: boolean("available").notNull().default(true),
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
    source: priceSourceEnum("source").notNull().default("admin"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("prices_product_date_idx").on(t.productId, t.validFrom),
    check("prices_price_check", sql`${t.price} > 0`),
    check("prices_valid_days_check", sql`${t.validDays} > 0`),
  ],
);

// ---------- بيانات المستخدم ----------

/** المستخدمين: بيسجّلوا بالإيميل أو برقم الموبايل (واحد منهم على الأقل) */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** إيميل بحروف صغيرة */
    email: text("email").unique(),
    /** رقم موبايل مصري بالصيغة الدولية: +201XXXXXXXXX */
    phone: text("phone").unique(),
    name: text("name").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "users_contact_check",
      sql`${t.email} is not null or ${t.phone} is not null`,
    ),
  ],
);

/**
 * أكواد الدخول (OTP) اللي بتتبعت للمستخدم. بنخزن hash للكود مش الكود نفسه،
 * والكود بيخلص بعد وقت قصير وليه عدد محاولات محدود.
 */
export const loginCodes = pgTable(
  "login_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** الإيميل أو الموبايل بعد توحيد الصيغة */
    target: text("target").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: smallint("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("login_codes_target_idx").on(t.target, t.createdAt)],
);

/** جلسات الدخول. الـ id هو hash للتوكن اللي في الكوكي، فلو القاعدة اتسربت التوكنات متتسرقش. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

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
    /** شقة، فيلا (تاسك #31)، أو محل/مكتب (تاسك #32) */
    kind: projectKindEnum("kind").notNull().default("flat"),
    /** البنود الإضافية اللي المستخدم اختارها: openings / ac / kitchen (تاسك #33) */
    extras: text("extras").array().notNull().default(sql`'{}'::text[]`),
    /** لينك المشاركة (للقراية بس). null = الشقة مش متشاركة */
    shareToken: text("share_token").unique(),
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
    /** الدور في الفيلا: 0 = الأرضي، −1 = البدروم */
    storey: smallint("storey").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("spaces_project_idx").on(t.projectId),
    check("spaces_size_check", sql`${t.length} > 0 and ${t.width} > 0`),
    check("spaces_openings_check", sql`${t.doors} >= 0 and ${t.windows} >= 0`),
    check("spaces_storey_check", sql`${t.storey} between -1 and 4`),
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

// ---------- عروض الأسعار ----------

/**
 * طلب عرض سعر من مورد لشقة (تاسك #27).
 * البنود متخزنة نسخة وقت الطلب، عشان لو المستخدم غيّر شقته بعدها المورد يفضل شايف اللي اتطلب منه.
 * طلب واحد لكل مورد في كل شقة: لو اتبعت تاني بيتحدّث.
 */
export const quoteRequests = pgTable(
  "quote_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    status: quoteStatusEnum("status").notNull().default("wait"),
    /** البنود والكميات اللي المورد بيشوفها */
    lines: jsonb("lines").$type<QuoteLine[]>().notNull(),
    /** تقدير سقف لخامات المورد وقت الطلب (للمستخدم بس) */
    est: money("est").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    /** رد المورد (تاسك #28): إجمالي سعر الخامات في العرض */
    offer: money("offer"),
    /** العرض صالح لكام يوم من وقت الرد */
    validDays: smallint("valid_days"),
    /** ملاحظة من المورد (مثلاً: شامل النقل) */
    note: text("note"),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "quote_requests_reply_check",
      sql`(${t.status} = 'wait' and ${t.offer} is null and ${t.validDays} is null and ${t.repliedAt} is null)
        or (${t.status} = 'ok' and ${t.offer} > 0 and ${t.validDays} > 0 and ${t.repliedAt} is not null)`,
    ),
    uniqueIndex("quote_requests_project_supplier_idx").on(
      t.projectId,
      t.supplierId,
    ),
    index("quote_requests_supplier_idx").on(t.supplierId, t.sentAt),
  ],
);

/**
 * مراجعة المقايسة من مهندس (تاسك #34). مراجعة واحدة لكل شقة: لو اتطلبت تاني بتبدأ من الأول.
 * requested: مستنية مهندس، in_review: مهندس أخدها، done: المهندس كتب ملاحظاته.
 */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .unique()
      .references(() => projects.id, { onDelete: "cascade" }),
    status: reviewStatusEnum("status").notNull().default("requested"),
    /** رسالة صاحب الشقة للمهندس (اختيارية) */
    message: text("message"),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    engineerId: uuid("engineer_id").references(() => users.id, { onDelete: "set null" }),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    verdict: reviewVerdictEnum("verdict"),
    /** رأي المهندس العام */
    summary: text("summary"),
    /** ملاحظة على كل حيز: { كود الحيز: الملاحظة } */
    notes: jsonb("notes").$type<Record<string, string>>().notNull().default({}),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("reviews_status_idx").on(t.status, t.requestedAt),
    check(
      "reviews_status_check",
      sql`(${t.status} = 'requested' and ${t.engineerId} is null and ${t.doneAt} is null)
        or (${t.status} = 'in_review' and ${t.claimedAt} is not null and ${t.doneAt} is null)
        or (${t.status} = 'done' and ${t.verdict} is not null and ${t.summary} is not null and ${t.doneAt} is not null)`,
    ),
  ],
);

/**
 * آراء المستخدمين من الموقع والتطبيق (تاسك #36).
 * ممكن تتبعت من غير حساب. الاسم أو الرقم بيتسجل بس لو المستخدم كتبه بنفسه في contact.
 */
export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** لو كان داخل بحساب (بيتمسح لو الحساب اتمسح) */
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    source: feedbackSourceEnum("source").notNull(),
    /** قد إيه سقف مفيد من 1 لـ 5 (اختياري) */
    rating: smallint("rating"),
    message: text("message").notNull(),
    /** طريقة تواصل لو حابب نكلمه (اختياري) */
    contact: text("contact"),
    /** الصفحة اللي كان فيها */
    page: text("page"),
    status: feedbackStatusEnum("status").notNull().default("new"),
    /** ملاحظة المدير، مثلاً: "اتعملها تاسك #40" */
    adminNote: text("admin_note"),
    createdAt: createdAt(),
  },
  (t) => [
    index("feedback_created_idx").on(t.createdAt),
    check("feedback_rating_check", sql`${t.rating} is null or ${t.rating} between 1 and 5`),
  ],
);

