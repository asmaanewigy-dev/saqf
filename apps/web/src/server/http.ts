import "server-only";
import { NextResponse } from "next/server";

/** رد بخطأ بالعربي بشكل ثابت: { error } */
export const fail = (status: number, error: string) =>
  NextResponse.json({ error }, { status });

export const noDb = () =>
  fail(503, "السيرفر مش متوصل بقاعدة بيانات لسه، فالدخول مش متاح دلوقتي.");

/**
 * حماية من الطلبات اللي جاية من مواقع تانية (CSRF):
 * أي طلب بيغيّر حاجة لازم يكون جاي من نفس الموقع.
 */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // مش من متصفح (curl مثلاً)، ومش معاه كوكيز المستخدم تلقائيًا
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** يقرا JSON من الطلب، ولو بايظ يرجّع {} */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json();
    return body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** لازم يكون داخل بحساب */
export const unauthorized = () => fail(401, "لازم تسجّل دخول الأول.");

/** المشروع مش موجود أو مش بتاعه (نفس الرد في الحالتين عشان محدش يعرف إن فيه مشروع بالكود ده) */
export const notFound = () => fail(404, "الشقة دي مش موجودة.");
