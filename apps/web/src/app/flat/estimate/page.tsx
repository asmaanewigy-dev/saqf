"use client";

import Link from "next/link";
import { EXTRAS, stalePrices, supplierRequests, TIER_NAME, todayIso } from "@saqf/engine";
import { EstimateNotes, EstimateSheet } from "@/components/estimate/EstimateSheet";
import { FeedbackCard } from "@/components/feedback/FeedbackCard";
import { ReviewSection } from "@/components/review/ReviewSection";
import { PdfButton } from "@/components/estimate/PdfButton";
import { ShareButton } from "@/components/estimate/ShareButton";
import { QuotesSection } from "@/components/quote/QuotesSection";
import { Card, useToast } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import { formatDateAr, formatFullDateAr, formatInt } from "@/lib/format";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";
import { useActiveQuotes } from "@/state/useActiveQuotes";
import s from "@/components/estimate/estimate.module.css";

/** شاشة المقايسة الكاملة والطباعة (تاسك #17) */
export default function EstimatePage() {
  const { flat } = useFlat();
  const quotes = useActiveQuotes();
  const { catalog, suppliers } = useCatalog();
  const toast = useToast();
  if (!flat) return null;
  const { project, spaces } = flat;
  const today = todayIso();
  const stale = stalePrices(spaces, project, today, catalog);


  return (
    <div className={s.page}>
      <div>
        <h1 className={s.title}>المقايسة</h1>
        <p className={s.meta}>
          {project.name} ·{" "}
          {project.status === "brick" ? "طوب أحمر" : "محارة جاهزة"} · ارتفاع{" "}
          <span className="n">{project.height}</span> م ·{" "}
          {formatFullDateAr(new Date())}
        </p>
      </div>

      {stale.length > 0 && (
        <Card id="prices" className={s.stale} aria-label="أسعار محتاجة تتأكد">
          <h2>أسعار محتاجة تتأكد</h2>
          <p className={s.muted}>
            الأسعار دي عدّت مدة صلاحيتها، فممكن تكون زادت أو قلّت في السوق. قبل
            ما تشتري، اسأل المورد على السعر النهارده.
          </p>
          <ul>
            {stale.map((x) => (
              <li key={`${x.key}:${x.tier}`}>
                <span>
                  <b>{x.item}</b> · {x.opt.name} ({TIER_NAME[x.tier]})
                  <br />
                  <small className={s.muted}>
                    {suppliers[x.opt.sup]?.name ?? x.opt.sup} · سعر{" "}
                    {formatDateAr(x.opt.date)} (من{" "}
                    <span className="n">{x.age}</span> يوم) ·{" "}
                    {x.spaces.join("، ")}
                  </small>
                </span>
                <span>
                  <span className="n">{formatInt(x.material)}</span>
                  <br />
                  <small className={s.muted}>خامات</small>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {spaces.length === 0 && (
        <Card>
          <p className={s.empty}>لسه مفيش أحياز في الشقة، فالمقايسة فاضية.</p>
          <Link href="/flat/add" className={`${ui.btn} ${ui.blue}`}>
            أضف أول حيز
          </Link>
        </Card>
      )}

      <EstimateSheet project={project} spaces={spaces} quotes={quotes} catalog={catalog} suppliers={suppliers} today={today} />

      {spaces.length > 0 && (
        <div className={s.noPrint}>
          <QuotesSection bySup={supplierRequests(spaces, project, catalog)} suppliers={suppliers} />
        </div>
      )}

      <ReviewSection />

      <EstimateNotes extras={project.extras} />
      {(project.extras?.length ?? 0) < EXTRAS.length && (
        <p className={`${s.noPrint} ${s.extrasHint}`}>
          عايز تحسب الأبواب والشبابيك أو التكييفات أو المطبخ الخشب؟{" "}
          <Link href="/flat/settings#extras">شغّلها من الإعدادات</Link>
        </p>
      )}

      <div className={`${s.noPrint} ${s.actions}`}>
        <PdfButton name={project.name} onError={() => toast("الطباعة مش متاحة هنا")} />
        <ShareButton disabled={spaces.length === 0} />
      </div>

      <div className={s.noPrint}>
        <FeedbackCard title="المقايسة دي فادتك؟" lead="قولنا لو فيه بند ناقص أو رقم مش منطقي، أو حاجة مش فاهمها." />
      </div>
    </div>
  );
}
