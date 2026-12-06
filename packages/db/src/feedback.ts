import { and, count, desc, eq, gt, isNull } from "drizzle-orm";
import type { Db } from "./client";
import { feedback } from "./schema";
import { isUuid, type Result } from "./validate";

/*
 * آراء المستخدمين (تاسك #36): بتتبعت من الموقع أو التطبيق، والمدير بيقراها
 * ويعلّم اللي اتعمل (مثلاً اتحوّل لتاسك على GitHub).
 */

export const FEEDBACK_LIMITS = { message: 1000, contact: 100, page: 200, adminNote: 300 } as const;
/** أقصى عدد آراء في الساعة: للحساب الواحد، ولكل اللي من غير حساب مع بعض (ضد الإغراق) */
export const FEEDBACK_PER_HOUR = { user: 10, anonymous: 100 } as const;

export type FeedbackSource = "web" | "mobile";
export type FeedbackStatus = "new" | "done";

export interface FeedbackInput {
  source: FeedbackSource;
  rating: number | null;
  message: string;
  contact: string | null;
  page: string | null;
}

export interface FeedbackItem extends FeedbackInput {
  id: string;
  status: FeedbackStatus;
  adminNote: string | null;
  /** كان داخل بحساب (من غير ما نوري مين) */
  signedIn: boolean;
  createdAt: string;
}

export class FeedbackLimit extends Error {
  constructor() {
    super("وصلنا آراء كتير في وقت قصير. جرّب تاني بعد شوية.");
    this.name = "FeedbackLimit";
  }
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function parseFeedback(body: Record<string, unknown>): Result<FeedbackInput> {
  const source = body.source ?? "web";
  if (source !== "web" && source !== "mobile") return { ok: false, error: "مصدر الرأي مش معروف" };
  let rating: number | null = null;
  if (body.rating !== undefined && body.rating !== null) {
    if (typeof body.rating !== "number" || !Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5)
      return { ok: false, error: "التقييم من 1 لـ 5" };
    rating = body.rating;
  }
  const message = text(body.message);
  if (message.length < 3) return { ok: false, error: "اكتب رأيك في كلمتين على الأقل" };
  if (message.length > FEEDBACK_LIMITS.message) return { ok: false, error: `الرأي أطول من ${FEEDBACK_LIMITS.message} حرف` };
  const contact = text(body.contact);
  if (contact.length > FEEDBACK_LIMITS.contact) return { ok: false, error: "طريقة التواصل طويلة أوي" };
  const page = text(body.page).slice(0, FEEDBACK_LIMITS.page);
  return { ok: true, value: { source, rating, message, contact: contact || null, page: page || null } };
}

export function parseFeedbackUpdate(body: Record<string, unknown>): Result<{ status?: FeedbackStatus; adminNote?: string | null }> {
  const out: { status?: FeedbackStatus; adminNote?: string | null } = {};
  if (body.status !== undefined) {
    if (body.status !== "new" && body.status !== "done") return { ok: false, error: "الحالة مش معروفة" };
    out.status = body.status;
  }
  if (body.adminNote !== undefined) {
    if (body.adminNote !== null && typeof body.adminNote !== "string") return { ok: false, error: "الملاحظة لازم تبقى نص" };
    const note = text(body.adminNote);
    if (note.length > FEEDBACK_LIMITS.adminNote) return { ok: false, error: `الملاحظة أطول من ${FEEDBACK_LIMITS.adminNote} حرف` };
    out.adminNote = note || null;
  }
  if (out.status === undefined && out.adminNote === undefined) return { ok: false, error: "مفيش حاجة تتغير" };
  return { ok: true, value: out };
}

/** يسجّل رأي. لو فيه آراء كتير في الساعة الأخيرة: FeedbackLimit */
export async function addFeedback(db: Db, userId: string | null, input: FeedbackInput, now = new Date()) {
  const since = new Date(now.getTime() - 3_600_000);
  const who = userId ? eq(feedback.userId, userId) : isNull(feedback.userId);
  const [row] = await db.select({ n: count() }).from(feedback).where(and(who, gt(feedback.createdAt, since)));
  if ((row?.n ?? 0) >= (userId ? FEEDBACK_PER_HOUR.user : FEEDBACK_PER_HOUR.anonymous)) throw new FeedbackLimit();
  const [created] = await db
    .insert(feedback)
    .values({ ...input, userId })
    .returning({ id: feedback.id });
  return created!.id;
}

const toItem = (r: typeof feedback.$inferSelect): FeedbackItem => ({
  id: r.id,
  source: r.source,
  rating: r.rating,
  message: r.message,
  contact: r.contact,
  page: r.page,
  status: r.status,
  adminNote: r.adminNote,
  signedIn: r.userId !== null,
  createdAt: r.createdAt.toISOString(),
});

/** كل الآراء للمدير، الأحدث الأول (أو حالة واحدة بس) */
export async function listFeedback(db: Db, status?: FeedbackStatus): Promise<FeedbackItem[]> {
  const rows = await db
    .select()
    .from(feedback)
    .where(status ? eq(feedback.status, status) : undefined)
    .orderBy(desc(feedback.createdAt))
    .limit(500);
  return rows.map(toItem);
}

/** ملخص سريع: العدد، والجديد، ومتوسط التقييم */
export function feedbackSummary(items: Pick<FeedbackItem, "rating" | "status">[]) {
  const rated = items.filter((i) => i.rating !== null);
  return {
    total: items.length,
    open: items.filter((i) => i.status === "new").length,
    average: rated.length ? Math.round((rated.reduce((a, i) => a + i.rating!, 0) / rated.length) * 10) / 10 : null,
  };
}

/** المدير بيعلّم الرأي اتعمل أو بيكتب ملاحظة. null لو مش موجود */
export async function updateFeedback(db: Db, id: string, patch: { status?: FeedbackStatus; adminNote?: string | null }) {
  if (!isUuid(id)) return null;
  const [row] = await db.update(feedback).set(patch).where(eq(feedback.id, id)).returning();
  return row ? toItem(row) : null;
}
