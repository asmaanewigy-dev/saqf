import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import type { Db } from "./client";
import { getProject, type StoredProject } from "./projects";
import { quoteRef } from "./quotes";
import { projects, reviews } from "./schema";
import { isUuid, type Result } from "./validate";

/*
 * مراجعة المقايسة من مهندس (تاسك #34).
 * صاحب الشقة بيطلب، والمهندس (من متغير البيئة ENGINEERS) بياخد الطلب ويكتب ملاحظاته.
 * المهندس بيشوف الشقة وميزانيتها، من غير اسم صاحبها أو إيميله أو رقمه.
 */

export const REVIEW_LIMITS = { message: 300, summary: 1000, note: 500 } as const;

export type ReviewStatus = "requested" | "in_review" | "done";
export type ReviewVerdict = "ok" | "changes";

/** المراجعة زي ما صاحب الشقة بيشوفها */
export interface OwnerReview {
  status: ReviewStatus;
  message: string | null;
  requestedAt: string;
  verdict: ReviewVerdict | null;
  summary: string | null;
  notes: Record<string, string>;
  doneAt: string | null;
  /** الشقة اتعدّلت بعد ما المهندس خلّص مراجعته */
  stale: boolean;
}

/** طلب في قايمة المهندس */
export interface EngineerReviewItem {
  id: string;
  ref: string;
  status: ReviewStatus;
  /** الطلب ده بتاعي (أنا اللي أخدته) */
  mine: boolean;
  projectName: string;
  kind: string;
  spaceCount: number;
  message: string | null;
  requestedAt: string;
  doneAt: string | null;
}

/** طلب مراجعة شغّال: مينفعش يتلغي أو يتطلب من جديد وهو مع المهندس */
export class ReviewBusy extends Error {
  constructor() {
    super("المهندس بيراجع المقايسة دلوقتي. استنى لحد ما يخلّص.");
    this.name = "ReviewBusy";
  }
}

/** مهندس تاني أخد الطلب قبلك */
export class ReviewTaken extends Error {
  constructor() {
    super("مهندس تاني أخد الطلب ده.");
    this.name = "ReviewTaken";
  }
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);

const optionalText = (v: unknown, what: string, max: number): string | null => {
  if (v === undefined || v === null) return null;
  if (typeof v !== "string") throw new Error(`${what} لازم يكون نص`);
  const t = v.trim();
  if (t.length > max) throw new Error(`${what} أطول من ${max} حرف`);
  return t || null;
};

const run = <T>(fn: () => T): Result<T> => {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
};

/** طلب المراجعة: { message? } */
export const parseReviewRequest = (v: unknown): Result<{ message: string | null }> =>
  run(() => {
    const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    return { message: optionalText(o.message, "الرسالة", REVIEW_LIMITS.message) };
  });

/** ملاحظات المهندس: { verdict, summary, notes: { كود الحيز: ملاحظة } } */
export const parseReviewSubmit = (
  v: unknown,
): Result<{ verdict: ReviewVerdict; summary: string; notes: Record<string, string> }> =>
  run(() => {
    if (!v || typeof v !== "object") throw new Error("بيانات المراجعة مش مظبوطة");
    const o = v as Record<string, unknown>;
    if (o.verdict !== "ok" && o.verdict !== "changes") throw new Error("اختار رأيك: المقايسة مظبوطة ولا محتاجة تعديلات");
    const summary = optionalText(o.summary, "الرأي العام", REVIEW_LIMITS.summary);
    if (!summary) throw new Error("اكتب رأيك العام في المقايسة");
    const raw = o.notes ?? {};
    if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("الملاحظات مش مظبوطة");
    const notes: Record<string, string> = {};
    for (const [id, text] of Object.entries(raw as Record<string, unknown>)) {
      const t = optionalText(text, "الملاحظة", REVIEW_LIMITS.note);
      if (t) notes[id] = t;
    }
    return { verdict: o.verdict, summary, notes };
  });

type ReviewRow = typeof reviews.$inferSelect;

const ownerView = (r: ReviewRow, projectUpdatedAt: Date): OwnerReview => ({
  status: r.status,
  message: r.message,
  requestedAt: r.requestedAt.toISOString(),
  verdict: r.status === "done" ? r.verdict : null,
  summary: r.status === "done" ? r.summary : null,
  notes: r.status === "done" ? r.notes : {},
  doneAt: iso(r.doneAt),
  stale: r.status === "done" && !!r.doneAt && projectUpdatedAt.getTime() > r.doneAt.getTime(),
});

async function ownedProject(db: Db, projectId: string, ownerId: string) {
  if (!isUuid(projectId)) return null;
  const [p] = await db
    .select({ id: projects.id, updatedAt: projects.updatedAt })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, ownerId)));
  return p ?? null;
}

/** مراجعة الشقة (أو null لو مفيش). undefined = الشقة مش بتاعته */
export async function reviewForOwner(db: Db, projectId: string, ownerId: string): Promise<OwnerReview | null | undefined> {
  const p = await ownedProject(db, projectId, ownerId);
  if (!p) return undefined;
  const [r] = await db.select().from(reviews).where(eq(reviews.projectId, projectId));
  return r ? ownerView(r, p.updatedAt) : null;
}

/** اطلب مراجعة (أو اطلبها من جديد بعد ما المهندس خلّص). وهي مع المهندس: ReviewBusy */
export async function requestReview(
  db: Db,
  projectId: string,
  ownerId: string,
  input: { message: string | null },
): Promise<OwnerReview | null> {
  const p = await ownedProject(db, projectId, ownerId);
  if (!p) return null;
  const [current] = await db.select().from(reviews).where(eq(reviews.projectId, projectId));
  if (current?.status === "in_review") throw new ReviewBusy();
  const fresh = {
    status: "requested" as const,
    message: input.message,
    requestedAt: new Date(),
    engineerId: null,
    claimedAt: null,
    verdict: null,
    summary: null,
    notes: {},
    doneAt: null,
  };
  const [r] = await db
    .insert(reviews)
    .values({ projectId, ...fresh })
    .onConflictDoUpdate({ target: reviews.projectId, set: fresh })
    .returning();
  return ownerView(r!, p.updatedAt);
}

/** الغي الطلب (بس لو لسه محدش أخده). false = مفيش طلب أو الشقة مش بتاعته */
export async function cancelReview(db: Db, projectId: string, ownerId: string): Promise<boolean> {
  const p = await ownedProject(db, projectId, ownerId);
  if (!p) return false;
  const [current] = await db.select().from(reviews).where(eq(reviews.projectId, projectId));
  if (!current) return false;
  if (current.status === "in_review") throw new ReviewBusy();
  await db.delete(reviews).where(eq(reviews.id, current.id));
  return true;
}

/** قايمة المهندس: الطلبات اللي مستنية مهندس، والطلبات اللي أخدها هو */
export async function engineerQueue(db: Db, engineerId: string): Promise<EngineerReviewItem[]> {
  const rows = await db
    .select({ r: reviews, name: projects.name, kind: projects.kind })
    .from(reviews)
    .innerJoin(projects, eq(projects.id, reviews.projectId))
    .where(or(eq(reviews.status, "requested"), eq(reviews.engineerId, engineerId)))
    .orderBy(asc(reviews.status), desc(reviews.requestedAt));
  const counts = rows.length
    ? await Promise.all(rows.map((x) => getProject(db, x.r.projectId).then((p) => p?.spaces.length ?? 0)))
    : [];
  return rows.map(({ r, name, kind }, i) => ({
    id: r.id,
    ref: quoteRef(r.id),
    status: r.status,
    mine: r.engineerId === engineerId,
    projectName: name,
    kind,
    spaceCount: counts[i]!,
    message: r.message,
    requestedAt: r.requestedAt.toISOString(),
    doneAt: iso(r.doneAt),
  }));
}

/** المهندس ياخد الطلب. null = مش موجود، ReviewTaken = مهندس تاني أخده */
export async function claimReview(db: Db, id: string, engineerId: string): Promise<boolean | null> {
  if (!isUuid(id)) return null;
  const [r] = await db
    .update(reviews)
    .set({ status: "in_review", engineerId, claimedAt: new Date() })
    .where(and(eq(reviews.id, id), eq(reviews.status, "requested")))
    .returning({ id: reviews.id });
  if (r) return true;
  const [exists] = await db.select({ engineerId: reviews.engineerId }).from(reviews).where(eq(reviews.id, id));
  if (!exists) return null;
  if (exists.engineerId === engineerId) return true;
  throw new ReviewTaken();
}

/** الطلب بالشقة كاملة، للمهندس اللي أخده بس */
export async function reviewForEngineer(
  db: Db,
  id: string,
  engineerId: string,
): Promise<{
  id: string;
  ref: string;
  status: ReviewStatus;
  message: string | null;
  verdict: ReviewVerdict | null;
  summary: string | null;
  notes: Record<string, string>;
  project: StoredProject["project"];
  spaces: StoredProject["spaces"];
} | null> {
  if (!isUuid(id)) return null;
  const [r] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.engineerId, engineerId), inArray(reviews.status, ["in_review", "done"])));
  if (!r) return null;
  const p = await getProject(db, r.projectId);
  if (!p) return null;
  return {
    id: r.id,
    ref: quoteRef(r.id),
    status: r.status,
    message: r.message,
    verdict: r.verdict,
    summary: r.summary,
    notes: r.notes,
    project: p.project,
    spaces: p.spaces,
  };
}

/** المهندس يبعت ملاحظاته (أو يعدّلها). الملاحظات على أحياز مش في الشقة بتتشال */
export async function submitReview(
  db: Db,
  id: string,
  engineerId: string,
  input: { verdict: ReviewVerdict; summary: string; notes: Record<string, string> },
): Promise<boolean> {
  const current = await reviewForEngineer(db, id, engineerId);
  if (!current) return false;
  const ids = new Set(current.spaces.map((s) => s.id));
  const notes = Object.fromEntries(Object.entries(input.notes).filter(([k]) => ids.has(k)));
  await db
    .update(reviews)
    .set({ status: "done", verdict: input.verdict, summary: input.summary, notes, doneAt: new Date() })
    .where(eq(reviews.id, id));
  return true;
}
