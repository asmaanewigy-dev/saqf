"use client";

import Link from "next/link";
import { OUTDOOR_TYPES, savings, spaceTotal, stalePrices, todayIso, totals, unavailableChoices, usableBudget } from "@saqf/engine";
import { groupSpaces } from "@/lib/spaceTypes";
import { Plan } from "@/components/plan/Plan";
import { Icon } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import { formatDecimal, formatInt } from "@/lib/format";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";
import { useActiveQuotes } from "@/state/useActiveQuotes";
import { Gauge } from "./Gauge";
import s from "./home.module.css";

/** درجات الأزرق للأحياز من الأغلى للأرخص */
const RAMP = ["#2446F0", "#4563F4", "#6680F7", "#879CF9", "#A7B6FB", "#C3CEFC", "#DCE3FE", "#EEF1FF"];
const rampColor = (i: number) => RAMP[Math.min(i, RAMP.length - 1)]!;

/** شاشة الشقة الرئيسية (تاسك #11) */
export default function FlatHome() {
  const { flat, account } = useFlat();
  const quotes = useActiveQuotes();
  const { catalog } = useCatalog();
  if (!flat) return null;
  const { project, spaces } = flat;

  const t = totals(spaces, project, quotes, catalog);
  const cap = usableBudget(project);
  const diff = t.total - cap;
  // المساحة = أرضيات الأوض بس (الواجهة والسطح مش مساحة جوه المبنى)
  const area = spaces.filter((sp) => !OUTDOOR_TYPES.includes(sp.type)).reduce((sum, sp) => sum + (sp.type === "stairs" ? 2 * sp.L * sp.W : sp.L * sp.W), 0);
  const ranked = spaces.map((sp) => ({ sp, value: spaceTotal(sp, project, catalog) })).sort((a, b) => b.value - a.value);
  const parts = [...ranked.map((r, i) => ({ value: r.value, color: rampColor(i) })), { value: t.transport + t.quoteAdj, color: "#FFFFFF" }];
  const suggestions = savings(spaces, project, { catalog });
  const top3 = suggestions.slice(0, 3).reduce((sum, x) => sum + x.save, 0);
  const meta = [project.floor, `${formatDecimal(area)} م²`, project.status === "brick" ? "طوب أحمر" : "محارة جاهزة"].filter(Boolean);
  const stale = stalePrices(spaces, project, todayIso(), catalog);
  const missing = unavailableChoices(spaces, project, catalog);
  const costOf = new Map(ranked.map((r) => [r.sp.id, r.value]));

  return (
    <div className={s.page}>
      <div className={s.bar}>
        <div>
          <div className={s.meta}>
            {meta.map((m, i) => (
              <span key={i}>
                {i > 0 && " · "}
                <span className={m.includes("م²") ? "n" : undefined}>{m}</span>
              </span>
            ))}
          </div>
          <h1 className={s.name}>{project.name}</h1>
        </div>
        <div className={s.barActions}>
          {account?.user && (
            <Link href="/flat/projects" aria-label="شققي" className={ui.iconBtn}>
              <Icon name="list" />
            </Link>
          )}
          <Link href="/flat/settings" aria-label="إعدادات الشقة" className={ui.iconBtn}>
            <Icon name="edit" />
          </Link>
        </div>
      </div>

      <section className={s.hero} aria-label="التكلفة التقديرية">
        <div className={s.bar}>
          <span className={s.heroLabel}>التكلفة التقديرية {project.kind === "villa" ? "للفيلا" : "للشقة"}</span>
          <Link href="/flat/budget" className={s.heroLink}>
            عدّل السقف
          </Link>
        </div>
        <div>
          <span className={`${s.big} n`}>{formatInt(t.total)}</span> <span className={s.currency}>ج.م</span>
        </div>
        <Gauge total={t.total} cap={cap} parts={parts} />
        {spaces.length > 0 && (
        <div className={s.legend}>
          {ranked.slice(0, 4).map((r, i) => (
            <span key={r.sp.id}>
              <i style={{ background: rampColor(i) }} />
              {r.sp.name}
            </span>
          ))}
          <span>
            <i style={{ background: "#fff" }} />
            نقل
          </span>
        </div>
        )}
      </section>

      {diff > 0 ? (
        <Link href="/flat/budget" className={s.alert}>
          <span className={s.alertIcon}>
            <Icon name="down" />
          </span>
          <span className={s.alertText}>
            <b>
              فوق السقف بـ <span className="n">{formatInt(diff)}</span> ج.م
            </b>
            <small>
              {suggestions.length ? (
                <>
                  لقينا {Math.min(3, suggestions.length)} بدائل توفّر <span className="n">{formatInt(top3)}</span>
                </>
              ) : (
                "افتح قفل حيز في الميزانية عشان نقترح بدائل"
              )}
            </small>
          </span>
        </Link>
      ) : (
        <div className={`${s.alert} ${s.ok}`}>
          <span className={s.alertIcon}>
            <Icon name="check" />
          </span>
          <span className={s.alertText}>
            <b>
              تحت السقف بـ <span className="n">{formatInt(-diff)}</span> ج.م
            </b>
            <small>{project.reserve ? "ومعاك احتياطي 5٪ للمفاجآت" : "فكّر تسيب احتياطي للمفاجآت"}</small>
          </span>
        </div>
      )}

      {missing.length > 0 && (
        <Link href={`/flat/space/${missing[0]!.spaceIds[0]}`} className={`${s.alert} ${s.bad}`}>
          <span className={s.alertIcon}>
            <Icon name="close" />
          </span>
          <span className={s.alertText}>
            <b>
              {missing.length === 1 ? (
                "منتج اخترته مش متوفر دلوقتي"
              ) : (
                <>
                  <span className="n">{missing.length}</span> منتجات اخترتها مش متوفرة دلوقتي
                </>
              )}
            </b>
            <small>
              {missing.map((x) => `${x.item}: ${x.opt.name}`).join("، ")}. اختار بديل أو استنى المورد
            </small>
          </span>
        </Link>
      )}

      {stale.length > 0 && (
        <Link href="/flat/estimate#prices" className={s.alert}>
          <span className={s.alertIcon}>
            <Icon name="clock" />
          </span>
          <span className={s.alertText}>
            <b>
              {stale.length === 1 ? (
                "سعر في تقديرك عدّى مدة صلاحيته"
              ) : (
                <>
                  <span className="n">{stale.length}</span> من أسعار تقديرك عدّت مدة صلاحيتها
                </>
              )}
            </b>
            <small>التقدير ممكن يزيد أو يقل لحد ما الأسعار تتحدث. اعرف أنهي بنود</small>
          </span>
        </Link>
      )}

      <div className={s.secHead}>
        <h2>الأحياز</h2>
        <Link href="/flat/add" className={s.link}>
          + أضف حيز
        </Link>
      </div>

      {spaces.length === 0 ? (
        <div className={s.empty}>
          <p>لسه مفيش أحياز. ابدأ بأول غرفة في شقتك، وإحنا هنحسب البنود والتكلفة.</p>
          <Link href="/flat/add" className={`${ui.btn} ${ui.blue}`}>
            أضف أول حيز
          </Link>
        </div>
      ) : (
        groupSpaces(spaces, project.kind).map((g) => (
          <section key={g.key} className={s.group} aria-label={g.title ?? undefined}>
            {g.title && (
              <div className={s.groupHead}>
                <h3>{g.title}</h3>
                <span className="n">{formatInt(g.spaces.reduce((a, sp) => a + (costOf.get(sp.id) ?? 0), 0))}</span>
              </div>
            )}
            <div className={s.list}>
              {g.spaces.map((sp) => (
                <Link key={sp.id} href={`/flat/space/${sp.id}`} className={s.row}>
                  <Plan space={sp} width={56} height={44} />
                  <span className={s.rowText}>
                    <b>{sp.name}</b>
                    <small>
                      <span className="n">
                        {sp.L} × {sp.W}
                      </span>{" "}
                      م{sp.type === "stairs" ? "" : <> · <span className="n">{formatDecimal(sp.L * sp.W)}</span> م²</>}
                      {sp.keep ? " · محمي" : ""}
                    </small>
                  </span>
                  <span className={`${s.rowValue} n`}>{formatInt(costOf.get(sp.id) ?? 0)}</span>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
