/** نصوص فورم "رأيك" المشتركة بين الموقع والتطبيق (تاسك #36) */

export const FEEDBACK_MESSAGE_MAX = 1000;
export const FEEDBACK_CONTACT_MAX = 100;

/** التقييم: قد إيه سقف مفيد ليك؟ */
export const RATINGS = [
  ["1", "مش مفيد"],
  ["2", "شوية"],
  ["3", "مقبول"],
  ["4", "مفيد"],
  ["5", "مفيد جدًا"],
] as const;

/** رسالة الخطأ قبل الإرسال، أو null */
export function feedbackError(message: string): string | null {
  const m = message.trim();
  if (m.length < 3) return "اكتب رأيك في كلمتين على الأقل";
  if (m.length > FEEDBACK_MESSAGE_MAX) return `الرأي أطول من ${FEEDBACK_MESSAGE_MAX} حرف`;
  return null;
}

/** جسم الطلب لـ /api/feedback */
export const feedbackBody = (f: { rating: number | null; message: string; contact: string; page: string; source: "web" | "mobile" }) => ({
  source: f.source,
  rating: f.rating,
  message: f.message.trim(),
  contact: f.contact.trim() || null,
  page: f.page,
});
