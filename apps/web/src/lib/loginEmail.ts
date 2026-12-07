/*
 * إيميل كود الدخول (تاسك #37): بيتبعت عن طريق Resend (https://resend.com).
 * الدالة هنا من غير أي حاجة خاصة بالسيرفر، عشان تتختبر لوحدها.
 */

export interface EmailConfig {
  /** مفتاح Resend (RESEND_API_KEY) */
  apiKey: string;
  /** عنوان الإرسال (EMAIL_FROM)، مثلاً: سقف <login@saqf.app> */
  from: string;
}

/** إعدادات الإيميل من متغيرات البيئة، أو null لو ناقصة */
export function emailConfig(env: Record<string, string | undefined>): EmailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  return apiKey && from ? { apiKey, from } : null;
}

/** محتوى الإيميل: عنوان ونص عادي و HTML بسيط من اليمين للشمال */
export function loginEmail(code: string) {
  const subject = `كود الدخول لسقف: ${code}`;
  const text = `كود الدخول بتاعك في سقف: ${code}\n\nالكود صالح لمدة 10 دقايق. لو انت ما طلبتش الكود ده، تجاهل الإيميل.`;
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;color:#0b1530;line-height:1.7">
<p>كود الدخول بتاعك في <b>سقف</b>:</p>
<p dir="ltr" style="font-size:32px;font-weight:bold;letter-spacing:6px;text-align:right;margin:12px 0">${code}</p>
<p style="color:#555f74;font-size:14px">الكود صالح لمدة 10 دقايق. لو انت ما طلبتش الكود ده، تجاهل الإيميل.</p>
</div>`;
  return { subject, text, html };
}

/** يبعت الإيميل. بيرجّع true لو Resend قبله */
export async function sendLoginEmail(cfg: EmailConfig, to: string, code: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  const { subject, text, html } = loginEmail(code);
  try {
    const res = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: cfg.from, to: [to], subject, text, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
