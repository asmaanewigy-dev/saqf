import { desc, eq, inArray, sql } from "drizzle-orm";
import { supplierRequests, type QuoteLine } from "@saqf/engine";
import { loadCatalog, today } from "./catalog";
import type { Db } from "./client";
import { getProject } from "./projects";
import { projects, quoteRequests, suppliers } from "./schema";
import type { Result } from "./validate";

/*
 * طلبات عروض الأسعار (تاسك #27).
 * السيرفر هو اللي بيحسب بنود كل مورد من الشقة المحفوظة (مش من المتصفح)،
 * والمورد بيشوف بنوده وكمياته بس، من غير أي بيانات عن المستخدم.
 */

/** أقصى عدد موردين في طلب واحد */
export const MAX_QUOTE_SUPPLIERS = 20;

export const parseQuoteRequest = (v: unknown): Result<string[]> => {
  const list = (v as { suppliers?: unknown } | null)?.suppliers;
  if (!Array.isArray(list) || list.length === 0)
    return { ok: false, error: "اختار مورد واحد على الأقل" };
  if (list.length > MAX_QUOTE_SUPPLIERS)
    return { ok: false, error: `أقصى عدد ${MAX_QUOTE_SUPPLIERS} مورد في المرة` };
  if (!list.every((x) => typeof x === "string" && x.length > 0 && x.length <= 20))
    return { ok: false, error: "الموردين مش مظبوطين" };
  return { ok: true, value: [...new Set(list as string[])] };
};

/** عرض سعر زي ما صاحب الشقة بيشوفه */
export interface ProjectQuote {
  id: string;
  supplier: { code: string; name: string; area: string };
  status: "wait" | "ok";
  /** عدد البنود */
  items: number;
  /** تقدير سقف لخامات المورد وقت الطلب */
  est: number;
  sentAt: string;
}

/** طلب زي ما المورد بيشوفه: رقم مرجعي وبنود وكميات بس */
export interface SupplierQuoteRequest {
  id: string;
  ref: string;
  status: "wait" | "ok";
  sentAt: string;
  lines: QuoteLine[];
}

/** رقم قصير للطلب يتقال في التليفون */
export const quoteRef = (id: string) => id.slice(0, 6).toUpperCase();

/** فيه مورد في الطلب مالوش بنود في الشقة دي (أو مش موجود) */
export class NothingToQuote extends Error {
  constructor(public code: string) {
    super(`المورد ${code} مالوش بنود في الشقة دي`);
    this.name = "NothingToQuote";
  }
}

/** عروض شقة لصاحبها. null لو الشقة مش بتاعته. */
export async function listQuotes(
  db: Db,
  projectId: string,
  ownerId: string,
): Promise<ProjectQuote[] | null> {
  const owned = await getProject(db, projectId, ownerId);
  if (!owned) return null;
  const rows = await db
    .select({
      id: quoteRequests.id,
      code: suppliers.code,
      name: suppliers.name,
      area: suppliers.area,
      status: quoteRequests.status,
      items: sql<number>`jsonb_array_length(${quoteRequests.lines})::int`,
      est: quoteRequests.est,
      sentAt: quoteRequests.sentAt,
    })
    .from(quoteRequests)
    .innerJoin(suppliers, eq(suppliers.id, quoteRequests.supplierId))
    .where(eq(quoteRequests.projectId, projectId))
    .orderBy(desc(quoteRequests.sentAt), suppliers.code);
  return rows.map((r) => ({
    id: r.id,
    supplier: { code: r.code, name: r.name, area: r.area },
    status: r.status,
    items: r.items,
    est: r.est,
    sentAt: r.sentAt.toISOString(),
  }));
}

/**
 * يبعت طلب عرض سعر لكل مورد مختار بالبنود اللي جاية منه في الشقة (بأسعار يوم `on`).
 * لو المورد اتبعتله قبل كده، الطلب بيتحدّث بالكميات الجديدة ويرجع "مستني الرد".
 * بيرجّع null لو الشقة مش بتاعة المستخدم.
 */
export async function requestQuotes(
  db: Db,
  projectId: string,
  ownerId: string,
  codes: string[],
  on: string = today(),
): Promise<ProjectQuote[] | null> {
  const stored = await getProject(db, projectId, ownerId);
  if (!stored) return null;
  const { catalog } = await loadCatalog(db, on);
  const reqs = supplierRequests(stored.spaces, stored.project, catalog);
  const rows = await db
    .select({ id: suppliers.id, code: suppliers.code })
    .from(suppliers)
    .where(inArray(suppliers.code, codes));
  const idOf = new Map(rows.map((r) => [r.code, r.id]));
  for (const code of codes)
    if (!idOf.has(code) || !reqs[code]?.lines.length)
      throw new NothingToQuote(code);

  await db.transaction(async (tx) => {
    for (const code of codes) {
      const r = reqs[code]!;
      const values = {
        projectId,
        supplierId: idOf.get(code)!,
        lines: r.lines,
        est: Math.round(r.est * 100) / 100,
        status: "wait" as const,
        sentAt: new Date(),
      };
      await tx
        .insert(quoteRequests)
        .values(values)
        .onConflictDoUpdate({
          target: [quoteRequests.projectId, quoteRequests.supplierId],
          set: {
            lines: values.lines,
            est: values.est,
            status: "wait",
            sentAt: values.sentAt,
          },
        });
    }
    await tx
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(eq(projects.id, projectId));
  });
  return listQuotes(db, projectId, ownerId);
}

/** الطلبات اللي وصلت للمورد، الأحدث الأول */
export async function quoteRequestsForSupplier(
  db: Db,
  supplierId: string,
): Promise<SupplierQuoteRequest[]> {
  const rows = await db
    .select({
      id: quoteRequests.id,
      status: quoteRequests.status,
      sentAt: quoteRequests.sentAt,
      lines: quoteRequests.lines,
    })
    .from(quoteRequests)
    .where(eq(quoteRequests.supplierId, supplierId))
    .orderBy(desc(quoteRequests.sentAt))
    .limit(100);
  return rows.map((r) => ({
    id: r.id,
    ref: quoteRef(r.id),
    status: r.status,
    sentAt: r.sentAt.toISOString(),
    lines: r.lines,
  }));
}
