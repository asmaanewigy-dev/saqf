import "server-only";
import { maskIdentifier, type Identifier } from "@saqf/db";
import { emailConfig, sendLoginEmail } from "@/lib/loginEmail";

/**
 * وضع التجربة: الكود بيظهر على الشاشة بدل ما يتبعت.
 * شغال وقت التطوير، أو لو AUTH_DEV_CODES=1.
 * على النسخة الحقيقية على Vercel (VERCEL_ENV=production) مقفول دايمًا مهما كان المتغير:
 * لو اتفتح بالغلط، أي حد كان هيقدر يدخل بإيميل المدير.
 */
export const devCodesEnabled = () =>
  process.env.VERCEL_ENV !== "production" && (process.env.NODE_ENV !== "production" || process.env.AUTH_DEV_CODES === "1");

export type SendResult = { ok: true; devCode?: string } | { ok: false; error: string };

/** هل نقدر نبعت كود للنوع ده؟ (قبل ما نعمل الكود). null = تمام، أو رسالة الخطأ */
export function cannotSend(id: Identifier): string | null {
  if (devCodesEnabled()) return null;
  if (id.kind === "phone") return "الدخول برقم الموبايل لسه مش متاح. ادخل بإيميلك.";
  if (!emailConfig(process.env)) return "إرسال الأكواد لسه مش متفعّل على السيرفر.";
  return null;
}

/** يبعت كود الدخول: بالإيميل عن طريق Resend (SMS لسه مش متاح) */
export async function sendLoginCode(id: Identifier, code: string): Promise<SendResult> {
  if (devCodesEnabled()) {
    console.info(`[saqf] كود الدخول لـ ${maskIdentifier(id)}: ${code}`);
    return { ok: true, devCode: code };
  }
  const blocked = cannotSend(id);
  if (blocked) return { ok: false, error: blocked };
  const sent = await sendLoginEmail(emailConfig(process.env)!, id.value, code);
  if (!sent) {
    console.error(`[saqf] فشل إرسال كود الدخول لـ ${maskIdentifier(id)}`);
    return { ok: false, error: "مقدرناش نبعت الإيميل دلوقتي. جرّب تاني بعد شوية." };
  }
  return { ok: true };
}
