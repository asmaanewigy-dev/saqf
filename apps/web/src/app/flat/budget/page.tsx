"use client";

import { applySaving, savings, totals, usableBudget, type Saving } from "@saqf/engine";
import { Button, Card, Chip, Chips, IconButton, Switch, useToast } from "@/components/ui";
import { BUDGET_QUICK, canStepBudget, quickLabel, stepBudget } from "@/lib/budget";
import { formatInt } from "@/lib/format";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";
import { useActiveQuotes } from "@/state/useActiveQuotes";
import s from "./budget.module.css";

/** شاشة سقف الميزانية والتوفير (تاسك #16) */
export default function BudgetPage() {
  const { flat, update } = useFlat();
  const quotes = useActiveQuotes();
  const { catalog } = useCatalog();
  const toast = useToast();
  if (!flat) return null;
  const { project, spaces } = flat;

  const t = totals(spaces, project, quotes, catalog);
  const cap = usableBudget(project);
  const gap = t.total - cap;
  const max = Math.max(t.total, project.budget) * 1.25;
  const list = savings(spaces, project, { catalog });
  const hasFree = spaces.some((sp) => !sp.keep);

  const setBudget = (budget: number) => update((f) => ({ ...f, project: { ...f.project, budget } }));
  const toggleKeep = (id: string) =>
    update((f) => ({ ...f, spaces: f.spaces.map((sp) => (sp.id === id ? { ...sp, keep: !sp.keep } : sp)) }));
  const apply = (sv: Saving) => {
    update((f) => ({ ...f, spaces: applySaving(f.spaces, sv) }));
    toast(`وفّرت ${formatInt(sv.save)} ج.م`);
  };

  return (
    <>
      <section className={s.hero} aria-label="سقف الميزانية">
        <h1 className={s.title}>سقف ميزانيتك</h1>
        <div className={s.lead}>أقصى مبلغ للتشطيب، من غير الفرش والأجهزة.</div>
        <div className={`${s.bar} ${s.amount}`}>
          <IconButton
            icon="minus"
            label="قلّل 10,000"
            onHero
            disabled={!canStepBudget(project.budget, -1)}
            onClick={() => setBudget(stepBudget(project.budget, -1))}
          />
          <div className={s.center} aria-live="polite">
            <div className={`${s.money} n`}>{formatInt(project.budget)}</div>
            <div className={s.unit}>جنيه مصري</div>
          </div>
          <IconButton
            icon="plus"
            label="زوّد 10,000"
            onHero
            disabled={!canStepBudget(project.budget, 1)}
            onClick={() => setBudget(stepBudget(project.budget, 1))}
          />
        </div>
        <div className={s.quick} role="group" aria-label="قيم سريعة">
          {BUDGET_QUICK.map((v) => (
            <button key={v} type="button" aria-pressed={project.budget === v} onClick={() => setBudget(v)}>
              {quickLabel(v)}
            </button>
          ))}
        </div>
      </section>

      <div className={s.body}>
        <Card className={s.compare}>
          <div className={s.col} role="img" aria-label={`التقدير ${formatInt(t.total)} والسقف ${formatInt(cap)}`}>
            <div className={s.colFill} style={{ height: `${Math.min(100, (t.total / max) * 100).toFixed(1)}%` }} />
            <div className={s.colCap} style={{ bottom: `${Math.min(98, (cap / max) * 100).toFixed(1)}%` }} />
          </div>
          <div className={s.figures}>
            <div>
              <small>تقدير الشقة الحالي</small>
              <b className={`${s.figure} n`}>{formatInt(t.total)} ج.م</b>
            </div>
            <div>
              <small>{project.reserve ? "المتاح بعد الاحتياطي" : "المتاح للتشطيب"}</small>
              <b className={`${s.figure} n`}>{formatInt(cap)} ج.م</b>
            </div>
            <b className={`${s.verdict} ${gap > 0 ? s.bad : s.good}`}>
              {gap > 0 ? "محتاج توفّر " : "تمام، فاضلك "}
              <span className="n">{formatInt(Math.abs(gap))}</span>
              {gap > 0 ? "" : " تحت السقف"}
            </b>
          </div>
        </Card>

        <Switch
          checked={project.reserve}
          onChange={(reserve) => update((f) => ({ ...f, project: { ...f.project, reserve } }))}
          title="سيب 5٪ احتياطي للمفاجآت"
          description="شروخ، زيادة أسعار، أو بند اتنسى"
        />

        {spaces.length > 0 && (
          <div>
            <h2 className={s.keepHead}>متلمسش دول وأنت بتوفّر</h2>
            <div className={s.keepNote}>البدائل الأرخص هتتقترح في باقي الأحياز بس.</div>
            <Chips label="الأحياز المحمية">
              {spaces.map((sp) => (
                <Chip key={sp.id} pressed={!!sp.keep} onClick={() => toggleKeep(sp.id)}>
                  {sp.name}
                </Chip>
              ))}
            </Chips>
          </div>
        )}

        <Card>
          <h2 className={s.cardTitle}>بدائل توفّر من غير ما تغيّر الشكل العام</h2>
          {list.length ? (
            list.map((sv) => (
              <div key={`${sv.spaceId}-${sv.key}`} className={s.sv}>
                <span className={s.svText}>
                  {sv.spaceName}: {catalog[sv.key].name}
                  <small>
                    {sv.from} ← {sv.toName}
                  </small>
                </span>
                <span className={s.svAct}>
                  <b className={s.good}>
                    <span className="n">−{formatInt(sv.save)}</span>
                  </b>
                  <Button variant="outline" size="sm" onClick={() => apply(sv)} aria-label={`طبّق: ${sv.spaceName} ${catalog[sv.key].name}`}>
                    طبّق
                  </Button>
                </span>
              </div>
            ))
          ) : (
            <p className={s.empty}>
              {spaces.length === 0
                ? "لسه مفيش أحياز. أضف أول حيز وإحنا هنقترح بدائل."
                : hasFree
                  ? "كل البنود في الأحياز المفتوحة على المستوى الاقتصادي بالفعل."
                  : "كل الأحياز محمية. افتح حيز واحد على الأقل عشان نقترح بدائل."}
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
