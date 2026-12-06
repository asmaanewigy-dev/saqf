/*
 * مساعدات فورم لوحة الإدارة (تاسك #24): قراءة الأرقام من الخانات، وحساب اللي اتغيّر بس.
 */

/** "١٢٫٥" أو "1,250" ← 1250. خانة فاضية ← null، وكلام مش رقم ← NaN */
export function readNumber(input: string): number | null {
  const latin = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[٫]/g, ".")
    .replace(/[,،٬\s]/g, "");
  if (!latin) return null;
  return /^\d+(\.\d+)?$/.test(latin) ? Number(latin) : NaN;
}

/** نص للخانة من رقم (null ← فاضي) */
export const numText = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

/** الهالك بيتخزن كنسبة (0.1) وبيتكتب كنسبة مئوية (10) */
export const wasteToPercent = (w: number) => Math.round(w * 1000) / 10;
export const percentToWaste = (p: number) => Math.round(p * 10) / 1000;

/** الحقول اللي اتغيرت بس (عشان نبعت أقل حاجة للسيرفر) */
export function changed<T extends Record<string, unknown>>(before: T, after: T): Partial<T> {
  const out: Partial<T> = {};
  for (const k of Object.keys(after) as (keyof T)[]) if (after[k] !== before[k]) out[k] = after[k];
  return out;
}

/** عدد الأيام من تاريخ لحد النهارده */
export function daysSince(iso: string, now = new Date()): number {
  const [y, m, d] = iso.split("-").map(Number);
  const start = Date.UTC(y!, m! - 1, d!);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((today - start) / 86_400_000);
}
