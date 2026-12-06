"use client";

import Link from "next/link";
import { spaceLines, stalePrices, supplierRequests, TIER_NAME, todayIso, totals } from "@saqf/engine";
import { PriceDate } from "@/components/price/PriceDate";
import { QuotesSection } from "@/components/quote/QuotesSection";
import { Button, Card, useToast } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import {
  formatDateAr,
  formatDecimal,
  formatFullDateAr,
  formatInt,
} from "@/lib/format";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";
import { useActiveQuotes } from "@/state/useActiveQuotes";
import s from "./estimate.module.css";

/** شاشة المقايسة الكاملة والطباعة (تاسك #17) */
export default function EstimatePage() {
  const { flat } = useFlat();
  const quotes = useActiveQuotes();
  const { catalog, suppliers } = useCatalog();
  const toast = useToast();
  if (!flat) return null;
  const { project, spaces } = flat;
  const t = totals(spaces, project, quotes, catalog);
  const today = todayIso();
  const stale = stalePrices(spaces, project, today, catalog);

  const print = () => {
    try {
      window.print();
    } catch {
      toast("الطباعة مش متاحة هنا");
    }
  };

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

      {spaces.length === 0 ? (
        <Card>
          <p className={s.empty}>لسه مفيش أحياز في الشقة، فالمقايسة فاضية.</p>
          <Link href="/flat/add" className={`${ui.btn} ${ui.blue}`}>
            أضف أول حيز
          </Link>
        </Card>
      ) : (
        <div
          className={s.wrap}
          tabIndex={0}
          role="region"
          aria-label="جدول المقايسة"
        >
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">البند</th>
                <th scope="col">الوحدة</th>
                <th scope="col" className={s.r}>
                  كمية صافية
                </th>
                <th scope="col" className={s.r}>
                  كمية شراء
                </th>
                <th scope="col" className={s.r}>
                  سعر الوحدة
                </th>
                <th scope="col" className={s.r}>
                  الإجمالي
                </th>
                <th scope="col">المورد</th>
              </tr>
            </thead>
            {spaces.map((sp) => {
              const lines = spaceLines(sp, project, catalog);
              const sum = lines.reduce((acc, l) => acc + l.total, 0);
              return (
                <tbody key={sp.id}>
                  <tr className={s.group}>
                    <td colSpan={7}>
                      {sp.name}{" "}
                      <small>
                        <span className="n">
                          {sp.L} × {sp.W}
                        </span>{" "}
                        م
                      </small>
                    </td>
                  </tr>
                  {lines.map((l) => (
                    <tr key={l.key}>
                      <td>
                        {l.cat.name}
                        <br />
                        <span className={s.muted}>{l.opt.name}</span>
                      </td>
                      <td>{l.cat.unit}</td>
                      <td className={s.r}>
                        <span className="n">{formatDecimal(l.net)}</span>
                      </td>
                      <td className={s.r}>
                        <span className="n">{formatDecimal(l.purchase)}</span>
                      </td>
                      <td className={s.r}>
                        <span className="n">{formatInt(l.opt.price)}</span>
                      </td>
                      <td className={s.r}>
                        <span className="n">{formatInt(l.total)}</span>
                      </td>
                      <td>
                        {suppliers[l.opt.sup]?.name ?? l.opt.sup}
                        <br />
                        <span className={s.muted}>
                          <PriceDate opt={l.opt} today={today} short />
                        </span>
                      </td>
                    </tr>
                  ))}
                  <tr className={s.sub}>
                    <td colSpan={5}>إجمالي {sp.name}</td>
                    <td className={s.r}>
                      <span className="n">{formatInt(sum)}</span>
                    </td>
                    <td />
                  </tr>
                </tbody>
              );
            })}
          </table>
        </div>
      )}

      <Card className={s.sum} aria-label="ملخص المقايسة">
        <div>
          <span>خامات</span>
          <span className="n">{formatInt(t.material)}</span>
        </div>
        <div>
          <span>مصنعية</span>
          <span className="n">{formatInt(t.labor)}</span>
        </div>
        <div>
          <span>نقل وتحميل ومخلفات (2٪)</span>
          <span className="n">{formatInt(t.transport)}</span>
        </div>
        {t.quoteAdj !== 0 && (
          <div>
            <span>فرق العروض المؤكدة</span>
            <span className={`n ${t.quoteAdj < 0 ? s.good : s.bad}`}>
              {t.quoteAdj < 0 ? "−" : "+"}
              {formatInt(Math.abs(t.quoteAdj))}
            </span>
          </div>
        )}
        <div className={s.grand}>
          <span>الإجمالي</span>
          <span className="n">{formatInt(t.total)} ج.م</span>
        </div>
      </Card>

      {spaces.length > 0 && <QuotesSection bySup={supplierRequests(spaces, project, catalog)} suppliers={suppliers} />}

      <Card>
        <b>الافتراضات والاستثناءات</b>
        <ul className={s.notes}>
          <li>كمية الشراء = الصافي + الهالك، مقرّبة لأقرب كرتونة كاملة.</li>
          <li>
            الأبواب 90×210 سم، شبابيك الغرف 150×120، شباك الحمام 60×60، وبتتخصم
            بالكامل.
          </li>
          <li>
            غير شامل: الأبواب والشبابيك، المطبخ الخشب، التكييفات، الإشراف
            الهندسي، الضرائب.
          </li>
          <li>المقايسة تقديرية ولازم مراجعة مهندس قبل التعاقد.</li>
        </ul>
      </Card>

      <div className={s.noPrint}>
        <Button variant="outline" onClick={print}>
          اطبع المقايسة
        </Button>
      </div>
    </div>
  );
}
