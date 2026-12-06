import type { Quotes, SupplierRequest } from "@saqf/engine";
import type { QuoteItem } from "@/state/sync";
import { offerEnds } from "./format";

/*
 * عروض الموردين جوه الحساب (تاسك #29).
 * العرض المؤكد بيدخل في إجمالي الشقة بس لو:
 * - لسه في مدة صلاحيته، و
 * - الكميات زي ما هي من وقت الطلب (لو الشقة اتغيرت، العرض مبقاش على نفس الحاجة).
 */

export type QuoteState =
  /** مستني رد المورد */
  | "wait"
  /** عرض مؤكد وداخل في الإجمالي */
  | "active"
  /** المدة عدّت */
  | "expired"
  /** الشقة اتغيرت بعد الطلب */
  | "changed";

const lineId = (l: QuoteItem["lines"][number]) => `${l.key}:${l.tier}:${l.quantity}`;

/** نفس البنود ونفس الكميات؟ */
export function sameLines(a: QuoteItem["lines"], b: QuoteItem["lines"]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a.map(lineId));
  return b.every((l) => set.has(lineId(l)));
}

export function quoteState(q: QuoteItem, current: SupplierRequest | undefined, now: Date = new Date()): QuoteState {
  if (!q.reply) return "wait";
  if (offerEnds(q.reply.repliedAt, q.reply.validDays).getTime() < now.getTime()) return "expired";
  if (!current || !sameLines(q.lines, current.lines)) return "changed";
  return "active";
}

/** العروض اللي تدخل في حساب الإجمالي (بنفس شكل المحرك) */
export function activeQuotes(list: QuoteItem[], reqs: Record<string, SupplierRequest>, now: Date = new Date()): Quotes {
  const out: Quotes = {};
  for (const q of list)
    if (q.reply && quoteState(q, reqs[q.supplier.code], now) === "active")
      out[q.supplier.code] = { status: "ok", est: q.est, offer: q.reply.offer, days: q.reply.validDays };
  return out;
}

/** فرق العرض عن تقدير سقف: بالجنيه وبالنسبة (سالب = العرض أرخص) */
export function compareOffer(q: Pick<QuoteItem, "est" | "reply">) {
  if (!q.reply || q.est <= 0) return null;
  const diff = q.reply.offer - q.est;
  return { diff, pct: Math.round((diff / q.est) * 1000) / 10 };
}

/** مفتاح الرد عشان نعرف شافه ولا لأ (لو المورد عدّل رده، بيبقى رد جديد) */
export const replyKey = (q: QuoteItem) => (q.reply ? `${q.id}@${q.reply.repliedAt}` : null);

/** الردود اللي المستخدم لسه ما شافهاش */
export const unseenReplies = (list: QuoteItem[], seen: ReadonlySet<string>) =>
  list.filter((q) => {
    const k = replyKey(q);
    return k !== null && !seen.has(k);
  });
