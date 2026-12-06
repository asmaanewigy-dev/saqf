import { DEFAULT_VALID_DAYS, priceAge, priceStatus, type ProductOption } from "@saqf/engine";
import { formatDateAr } from "@/lib/format";
import s from "./price.module.css";

/**
 * تاريخ السعر، ولو عدّى مدة صلاحيته بيتعلّم "قديم" (تاسك #25).
 * `today` بصيغة YYYY-MM-DD (من todayIso).
 */
export function PriceDate({ opt, today, short }: { opt: ProductOption; today: string; short?: boolean }) {
  const status = priceStatus(opt, today);
  const days = opt.validDays ?? DEFAULT_VALID_DAYS;
  const age = priceAge(opt, today);
  const title =
    status === "stale"
      ? `السعر ده من ${age} يوم، وصالح لـ ${days} يوم بس. ممكن يكون اتغير.`
      : `السعر صالح لـ ${days} يوم من تاريخه`;
  return (
    <span className={status === "stale" ? s.stale : status === "soon" ? s.soon : undefined} title={title}>
      {short ? "" : "سعر "}
      {formatDateAr(opt.date)}
      {status === "stale" && " · قديم"}
    </span>
  );
}

/** "مش متوفر دلوقتي" لو المورد قال إن المنتج خلص */
export function Unavailable({ opt }: { opt: ProductOption }) {
  return opt.available === false ? <span className={s.off}> · مش متوفر دلوقتي</span> : null;
}
