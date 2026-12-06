"use client";

import { spaceTotal, TIER_NAME, totals, usableBudget, type Space } from "@saqf/engine";
import { spaceStats } from "@/lib/spaceStats";
import { Plan } from "@/components/plan/Plan";
import { Button, ChipSelect, IconButton, Stepper, Steps } from "@/components/ui";
import { hasStorey, STOREY_OPTIONS } from "@/lib/spaceTypes";
import { formatDecimal, formatInt } from "@/lib/format";
import { canStep, fieldLabel, limitsFor, stepField, type NumericField, type SpaceForm } from "@/lib/spaceForm";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";
import { useActiveQuotes } from "@/state/useActiveQuotes";
import s from "./space.module.css";

const FIELDS: NumericField[] = ["L", "W", "doors", "windows"];

/**
 * الخطوة 2: الأبعاد والفتحات، مع الرسمة والتكلفة اللحظية.
 * editing = الحيز الموجود لو بنعدّل أبعاده (بيحتفظ باختيارات خاماته في الحساب).
 */
export function DimsStep({
  form,
  onChange,
  onBack,
  onSave,
  editing,
}: {
  form: SpaceForm;
  onChange: (f: SpaceForm) => void;
  onBack: () => void;
  onSave: () => void;
  editing?: Space;
}) {
  const { flat } = useFlat();
  const quotes = useActiveQuotes();
  const { catalog } = useCatalog();
  if (!flat) return null;
  const { project, spaces } = flat;

  const preview: Space = { id: editing?.id ?? "preview", sel: editing?.sel ?? {}, keep: editing?.keep ?? false, ...form, storey: form.storey ?? editing?.storey ?? 0 };
  const cost = spaceTotal(preview, project, catalog);
  const others = spaces.filter((sp) => sp.id !== editing?.id);
  const house = totals([...others, preview], project, quotes, catalog).total;
  const cap = usableBudget(project);

  return (
    <>
      <div className={s.head}>
        <div className={s.bar}>
          <IconButton icon="back" label="رجوع" onClick={onBack} />
          {editing ? <span className={s.hint}>تعديل الأبعاد</span> : <Steps current={2} total={2} />}
          <span className={s.spacer} />
        </div>
        <h1 className={s.headTitle}>{form.name || "الحيز"}</h1>
        <div className={s.hint}>المقاسات الداخلية من الحيطة للحيطة، بالمتر.</div>
        <div className={s.planWrap}>
          <Plan space={preview} width={354} height={200} withDims />
        </div>
      </div>

      <div className={s.body}>
        {hasStorey(project.kind, form.type) && (
          <div className={s.storey}>
            <span className={s.label}>{form.type === "stairs" ? "السلم طالع من" : "في أنهي دور؟"}</span>
            <ChipSelect
              label="الدور"
              value={String(form.storey ?? 0)}
              options={STOREY_OPTIONS}
              onChange={(v) => onChange({ ...form, storey: Number(v) })}
            />
          </div>
        )}
        {FIELDS.filter((field) => limitsFor(form.type, field).max > 0).map((field) => (
          <Stepper
            key={field}
            label={fieldLabel(form.type, field)}
            display={field === "L" || field === "W" ? `${formatDecimal(form[field])} m` : String(form[field])}
            onDecrease={() => onChange(stepField(form, field, -1))}
            onIncrease={() => onChange(stepField(form, field, 1))}
            canDecrease={canStep(form, field, -1)}
            canIncrease={canStep(form, field, 1)}
          />
        ))}
        <div className={s.stats}>
          {spaceStats(preview, project.height).map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b className="n">{v}</b>
            </div>
          ))}
        </div>
        {form.type === "stairs" ? (
          <p className={s.note}>
            عدد الدرج من ارتفاع الدور <span className="n">{formatDecimal(project.height)}</span> م + 20 سم بلاطة، والدرجة 17 سم.
          </p>
        ) : form.type !== "facade" && form.type !== "roof" && form.type !== "storefront" ? (
          <p className={s.note}>
            ارتفاع السقف <span className="n">{formatDecimal(project.height)}</span> م من الإعدادات.
          </p>
        ) : null}
      </div>

      <div className={s.dock}>
        <div className={s.bar}>
          <span className={s.dockLevel}>الحيز ده بالمستوى {TIER_NAME[project.level]}</span>
          <b className={`${s.dockCost} n`}>{formatInt(cost)} ج.م</b>
        </div>
        <div className={s.dockHouse} aria-live="polite">
          الشقة هتبقى <span className="n">{formatInt(house)}</span> —{" "}
          {house > cap ? (
            <>
              فوق السقف بـ <span className="n">{formatInt(house - cap)}</span>
            </>
          ) : (
            <>
              تحت السقف بـ <span className="n">{formatInt(cap - house)}</span>
            </>
          )}
        </div>
        <Button variant="yellow" onClick={onSave}>
          {editing ? "احفظ الأبعاد" : "احفظ واختار الخامات"}
        </Button>
      </div>
    </>
  );
}
