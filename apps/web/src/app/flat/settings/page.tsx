"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EXTRA_NAME, EXTRAS, TIER_NAME, type BuildingStatus, type Extra, type ProjectKind, type Tier } from "@saqf/engine";
import {
  Button,
  Card,
  ChipSelect,
  Sheet,
  Stepper,
  Switch,
  useToast,
} from "@/components/ui";
import { formatDecimal } from "@/lib/format";
import {
  canStepHeight,
  changeLevel,
  DEFAULT_FLAT_NAME,
  stepHeight,
} from "@/lib/settings";
import { EXTRA_HINT, kindNoun } from "@/lib/spaceTypes";
import { FeedbackCard } from "@/components/feedback/FeedbackCard";
import { AccountCard } from "@/components/account/AccountCard";
import { useFlat } from "@/state/FlatProvider";
import s from "./settings.module.css";

const STATUS_OPTIONS = [
  ["brick", "طوب أحمر"],
  ["plastered", "محارة جاهزة"],
] as const satisfies readonly (readonly [BuildingStatus, string])[];

const KIND_OPTIONS = [
  ["flat", "شقة"],
  ["villa", "فيلا أو بيت"],
  ["commercial", "محل أو مكتب"],
] as const satisfies readonly (readonly [ProjectKind, string])[];

const LEVEL_OPTIONS = (["eco", "mid", "lux"] as const).map(
  (t) => [t, TIER_NAME[t]] as const,
);

/** شاشة إعدادات الشقة (تاسك #18) */
export default function SettingsPage() {
  const { flat, update, loadDemo } = useFlat();
  const toast = useToast();
  const router = useRouter();
  const [confirmReset, setConfirmReset] = useState(false);
  if (!flat) return null;
  const { project } = flat;
  const nameEmpty = project.name.trim() === "";

  const setProject = (patch: Partial<typeof project>) =>
    update((f) => ({ ...f, project: { ...f.project, ...patch } }));

  const extras = project.extras ?? [];
  const toggleExtra = (x: Extra, on: boolean) => {
    setProject({ extras: on ? [...extras.filter((e) => e !== x), x] : extras.filter((e) => e !== x) });
    toast(on ? `دخل في التقدير: ${EXTRA_NAME[x]}` : `خرج من التقدير: ${EXTRA_NAME[x]}`);
  };

  const setLevel = (level: Tier) => {
    if (level === project.level) return;
    update((f) => changeLevel(f, level));
    toast(`اتطبّق المستوى ${TIER_NAME[level]} على كل البنود`);
  };

  const reset = () => {
    loadDemo(project.kind);
    setConfirmReset(false);
    toast("رجعنا للبيانات التجريبية");
    router.push("/flat");
  };

  return (
    <div className={s.page}>
      <h1 className={s.title}>إعدادات {kindNoun(project.kind)}</h1>

      <AccountCard />

      <div>
        <label htmlFor="flat-name" className={s.label}>
          اسم الشقة
        </label>
        <input
          id="flat-name"
          className={s.input}
          value={project.name}
          maxLength={40}
          aria-invalid={nameEmpty}
          aria-describedby={nameEmpty ? "flat-name-error" : undefined}
          onChange={(e) => setProject({ name: e.target.value })}
          onBlur={() => nameEmpty && setProject({ name: DEFAULT_FLAT_NAME })}
        />
        {nameEmpty && (
          <p id="flat-name-error" className={s.error} role="alert">
            اكتب اسم للشقة
          </p>
        )}
      </div>

      <div className={s.group}>
        <b>نوع المبنى</b>
        <ChipSelect
          label="نوع المبنى"
          value={project.kind ?? "flat"}
          options={KIND_OPTIONS}
          onChange={(kind) => setProject({ kind })}
        />
        {project.kind === "villa" && (
          <p className={s.hint}>
            في الفيلا كل حيز بيبقى في دور، وتقدر تضيف السلم والواجهات والسطح.
          </p>
        )}
        {project.kind === "commercial" && (
          <p className={s.hint}>
            في المحل أو المكتب بتضيف صالة عرض أو مكتب (بسقف معلق وإنارة تجارية)، وواجهة زجاج بباب وصاج.
          </p>
        )}
      </div>

      {project.kind !== "villa" && (
      <div>
        <label htmlFor="flat-floor" className={s.label}>
          الدور (اختياري)
        </label>
        <input
          id="flat-floor"
          className={s.input}
          value={project.floor}
          maxLength={30}
          placeholder="مثلاً: الدور الخامس"
          onChange={(e) => setProject({ floor: e.target.value })}
        />
      </div>
      )}

      <Stepper
        label={project.kind === "villa" ? "ارتفاع الدور" : "ارتفاع السقف"}
        display={`${formatDecimal(project.height)} m`}
        onDecrease={() =>
          setProject({ height: stepHeight(project.height, -1) })
        }
        onIncrease={() => setProject({ height: stepHeight(project.height, 1) })}
        canDecrease={canStepHeight(project.height, -1)}
        canIncrease={canStepHeight(project.height, 1)}
      />

      <div className={s.group}>
        <b>حالة الشقة</b>
        <ChipSelect
          label="حالة الشقة"
          value={project.status}
          options={STATUS_OPTIONS}
          onChange={(status) => setProject({ status })}
        />
      </div>

      <div className={s.group}>
        <b>مستوى التشطيب الافتراضي</b>
        <ChipSelect
          label="مستوى التشطيب الافتراضي"
          value={project.level}
          options={LEVEL_OPTIONS}
          onChange={setLevel}
        />
        <p className={s.hint}>
          تغيير المستوى بيرجّع كل البنود للمنتج الافتراضي في المستوى الجديد.
        </p>
      </div>

      <section id="extras" className={s.group} aria-label="بنود إضافية">
        <b>بنود إضافية</b>
        <p className={s.hint}>
          البنود دي مش محسوبة غير لو اخترتها. شغّل اللي عايز تشتريه مع التشطيب.
        </p>
        {EXTRAS.map((x) => (
          <Switch
            key={x}
            title={EXTRA_NAME[x]}
            description={EXTRA_HINT[x]}
            checked={extras.includes(x)}
            onChange={(on) => toggleExtra(x, on)}
          />
        ))}
      </section>

      <FeedbackCard />

      <Card>
        <p className={s.note}>
          الأسعار وأسماء الموردين في النسخة دي افتراضية. في النسخة الحقيقية
          الأسعار بتيجي من موردين الإسكندرية بتاريخ التحديث ومدة الصلاحية.{" "}
          <Link href="/privacy">سياسة الخصوصية</Link>
        </p>
      </Card>

      <Button
        variant="outline"
        className={s.reset}
        onClick={() => setConfirmReset(true)}
      >
        ارجع للبيانات التجريبية
      </Button>

      <Sheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        label="تأكيد الرجوع للبيانات التجريبية"
      >
        <div className={s.confirm}>
          <h2>ترجع للبيانات التجريبية؟</h2>
          <p>
            كل الأحياز والاختيارات اللي عملتها في الشقة دي هتتمسح، ومش هتقدر
            ترجّعها.
          </p>
          <Button variant="danger" onClick={reset}>
            أيوه، امسح وارجع
          </Button>
          <Button variant="outline" onClick={() => setConfirmReset(false)}>
            لأ، سيبها
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
