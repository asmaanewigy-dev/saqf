"use client";

import { useState } from "react";
import { Button, IconButton, Steps } from "@/components/ui";
import { changeType, nameError, type SpaceForm } from "@/lib/spaceForm";
import { SPACE_TYPES, typesFor } from "@/lib/spaceTypes";
import { useFlat } from "@/state/FlatProvider";
import { TypeIcon } from "./TypeIcon";
import s from "./space.module.css";

/** الخطوة 1: نوع الحيز واسمه */
export function TypeStep({
  form,
  onChange,
  onNext,
  onCancel,
}: {
  form: SpaceForm;
  onChange: (f: SpaceForm) => void;
  onNext: () => void;
  onCancel: () => void;
}) {
  const { flat } = useFlat();
  const [showError, setShowError] = useState(false);
  const error = nameError(form);

  return (
    <div className={s.page}>
      <div className={s.bar}>
        <IconButton icon="close" label="إلغاء" onClick={onCancel} />
        <Steps current={1} total={2} />
        <span className={s.spacer} />
      </div>
      <div>
        <h1 className={s.title}>إيه نوع الحيز؟</h1>
        <p className={s.lead}>{flat?.project.kind === "villa"
            ? "النوع بيحدد البنود اللي هنحسبها: السلم فيه رخام ودرابزين، والواجهة دهان أو حجر، والسطح عزل وبلاط."
            : "النوع بيحدد البنود اللي هنحسبها: الحمام فيه عزل وسباكة، والغرف فيها دهانات ووزرة."}</p>
      </div>
      <div className={s.types}>
        {typesFor(flat?.project.kind).map((type) => {
          const t = SPACE_TYPES[type];
          return (
            <button key={type} type="button" className={s.type} aria-pressed={form.type === type} onClick={() => onChange(changeType(form, type))}>
              <TypeIcon glyph={t.glyph} />
              <b>{t.name}</b>
              <small>{t.hint}</small>
            </button>
          );
        })}
      </div>
      <div>
        <label htmlFor="space-name" className={s.label}>
          اسم الحيز
        </label>
        <input
          id="space-name"
          className={s.input}
          value={form.name}
          maxLength={40}
          aria-invalid={showError && !!error}
          aria-describedby={showError && error ? "space-name-error" : undefined}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
        />
        {showError && error && (
          <p id="space-name-error" className={s.error} role="alert">
            {error}
          </p>
        )}
      </div>
      <Button
        variant="blue"
        onClick={() => {
          if (error) setShowError(true);
          else onNext();
        }}
      >
        التالي: الأبعاد
      </Button>
    </div>
  );
}
