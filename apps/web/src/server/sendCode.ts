import "server-only";
import { maskIdentifier, type Identifier } from "@saqf/db";

/**
 * وضع التجربة: الكود بيظهر على الشاشة بدل ما يتبعت.
 * شغال وقت التطوير، أو لو AUTH_DEV_CODES=1. لازم يتقفل في النسخة الحقيقية.
 */
export const devCodesEnabled = () =>
  process.env.NODE_ENV !== "production" || process.env.AUTH_DEV_CODES === "1";

export type SendResult =
  | { ok: true; devCode?: string }
  | { ok: false; error: string };

/**
 * يبعت كود الدخول للمستخدم.
 * لسه مفيش خدمة إيميل أو SMS متوصلة (محتاجة حساب عند مزوّد خدمة)، فحاليًا وضع التجربة بس.
 */
export async function sendLoginCode(
  id: Identifier,
  code: string,
): Promise<SendResult> {
  if (devCodesEnabled()) {
    console.info(`[saqf] كود الدخول لـ ${maskIdentifier(id)}: ${code}`);
    return { ok: true, devCode: code };
  }
  return { ok: false, error: "إرسال الأكواد لسه مش متفعّل على السيرفر." };
}
