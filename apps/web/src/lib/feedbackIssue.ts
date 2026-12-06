import type { FeedbackItem } from "@saqf/db";
import { RATINGS } from "@saqf/shared/feedback";

/** اسم التقييم: 5 ← "مفيد جدًا" */
export const ratingName = (r: number | null) => (r ? (RATINGS.find(([v]) => v === String(r))?.[1] ?? null) : null);

/** نص جاهز لتاسك على GitHub من رأي (المدير بيلزقه في issue جديد): أول سطر عنوان */
export function issueText(f: Pick<FeedbackItem, "message" | "rating" | "source" | "page" | "createdAt">) {
  const title = f.message.split("\n")[0]!.slice(0, 70);
  const meta = [f.source === "mobile" ? "التطبيق" : "الموقع", f.page && `صفحة ${f.page}`, ratingName(f.rating) && `التقييم: ${ratingName(f.rating)}`, f.createdAt.slice(0, 10)].filter(Boolean);
  return `${title}\n\n## رأي المستخدم\n> ${f.message.replace(/\n/g, "\n> ")}\n\n(${meta.join(" · ")})\n\n## المطلوب\n- [ ] `;
}
