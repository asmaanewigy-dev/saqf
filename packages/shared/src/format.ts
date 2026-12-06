/** رقم صحيح بفواصل الآلاف: 261961.4 ← "261,961" */
export const formatInt = (n: number) => Math.round(n).toLocaleString("en-US");

/** رقم بخانتين عشريتين: 4 ← "4.00" */
export const formatDecimal = (n: number) =>
  (Math.round(n * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** تاريخ بالعربي: "2026-11-03" ← "3 نوفمبر" */
export const formatDateAr = (iso: string) =>
  new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "long" });

/** تاريخ كامل بالعربي: "6 ديسمبر 2026" (بالأرقام العربية الهندية زي باقي التواريخ) */
export const formatFullDateAr = (d: Date) =>
  d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });

/** آخر يوم العرض صالح فيه: من وقت الرد + عدد الأيام */
export const offerEnds = (repliedAt: string, days: number) => new Date(new Date(repliedAt).getTime() + days * 86_400_000);
