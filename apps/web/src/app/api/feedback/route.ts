import { NextResponse } from "next/server";
import { addFeedback, FeedbackLimit, parseFeedback } from "@saqf/db";
import { getDb } from "@/server/db";
import { fail, noDb, readJson, sameOrigin } from "@/server/http";
import { currentUser } from "@/server/session";

/**
 * رأي من الموقع أو التطبيق (تاسك #36): { message, rating?, contact?, page?, source? }
 * من غير حساب عادي. لو داخل بحساب بنربط الرأي بيه (من غير ما المدير يشوف مين).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();
  const input = parseFeedback(await readJson(req));
  if (!input.ok) return fail(400, input.error);
  const user = await currentUser();
  try {
    await addFeedback(db, user?.id ?? null, input.value);
  } catch (e) {
    if (e instanceof FeedbackLimit) return fail(429, e.message);
    throw e;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
