import { spaceLines, totals, type Catalog, type Extra, type Project, type Quotes, type Space, type Supplier } from "@saqf/engine";
import { PriceDate } from "@/components/price/PriceDate";
import { Card } from "@/components/ui";
import { formatDecimal, formatInt } from "@/lib/format";
import { estimateNotes, flatMeta } from "@saqf/shared/estimate";
import { groupSpaces, spaceWhere } from "@/lib/spaceTypes";
import s from "./estimate.module.css";

/**
 * جدول المقايسة والملخص والافتراضات.
 * نفس الشكل في المقايسة بتاعتك، وفي لينك المشاركة، وفي الـ PDF (تاسك #30).
 */
export function EstimateSheet({
  project,
  spaces,
  quotes,
  catalog,
  suppliers,
  today,
}: {
  project: Project;
  spaces: Space[];
  quotes: Quotes;
  catalog: Catalog;
  suppliers: Record<string, Supplier>;
  today: string;
}) {
  const t = totals(spaces, project, quotes, catalog);
  return (
    <>
      {spaces.length > 0 && (
        <div className={s.wrap} tabIndex={0} role="region" aria-label="جدول المقايسة">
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
            {groupSpaces(spaces, project.kind).flatMap((g) => g.spaces).map((sp) => {
              const lines = spaceLines(sp, project, catalog);
              const sum = lines.reduce((acc, l) => acc + l.total, 0);
              return (
                <tbody key={sp.id}>
                  <tr className={s.group}>
                    <td colSpan={7}>
                      {sp.name}{" "}
                      <small>
                        {spaceWhere(sp, project.kind) && <>{spaceWhere(sp, project.kind)} · </>}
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
    </>
  );
}

/** الافتراضات والاستثناءات اللي المقايسة مبنية عليها */
export function EstimateNotes({ extras = [] }: { extras?: Extra[] }) {
  return (
    <Card>
      <b>الافتراضات والاستثناءات</b>
      <ul className={s.notes}>
        {estimateNotes(extras).map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Card>
  );
}

export { flatMeta };
