import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { EXTRA_NAME, EXTRAS, TIER_NAME, type BuildingStatus, type Extra, type ProjectKind, type Tier } from "@saqf/engine";
import { formatDecimal } from "@saqf/shared/format";
import { canStepHeight, changeLevel, DEFAULT_FLAT_NAME, stepHeight } from "@saqf/shared/settings";
import { EXTRA_HINT, kindNoun } from "@saqf/shared/spaceTypes";
import { useFlat } from "@/state/flat";
import { Button, Card, ChipSelect, FeedbackCard, Field, Screen, Sheet, Stepper, SwitchRow, Txt, useToast } from "@/ui";

const STATUS_OPTIONS = [
  ["brick", "طوب أحمر"],
  ["plastered", "محارة جاهزة"],
] as const satisfies readonly (readonly [BuildingStatus, string])[];

const KIND_OPTIONS = [
  ["flat", "شقة"],
  ["villa", "فيلا أو بيت"],
  ["commercial", "محل أو مكتب"],
] as const satisfies readonly (readonly [ProjectKind, string])[];

const LEVEL_OPTIONS = (["eco", "mid", "lux"] as const).map((t) => [t, TIER_NAME[t]] as const);

/** إعدادات الشقة (نفس الموقع) */
export default function Settings() {
  const { flat, update, clear } = useFlat();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  if (!flat) return null;
  const { project } = flat;
  const nameEmpty = project.name.trim() === "";
  const extras = project.extras ?? [];

  const setProject = (patch: Partial<typeof project>) => update((f) => ({ ...f, project: { ...f.project, ...patch } }));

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
    setConfirmReset(false);
    clear();
    router.replace("/start");
  };

  return (
    <Screen>
      <Txt variant="title" role="heading">
        إعدادات {kindNoun(project.kind)}
      </Txt>

      <Field
        label="اسم الشقة"
        value={project.name}
        maxLength={40}
        onChangeText={(name) => setProject({ name })}
        onBlur={() => nameEmpty && setProject({ name: DEFAULT_FLAT_NAME })}
        error={nameEmpty ? "اكتب اسم للشقة" : null}
      />

      <View style={{ gap: 8 }}>
        <Txt weight="bold">نوع المبنى</Txt>
        <ChipSelect label="نوع المبنى" value={project.kind ?? "flat"} options={KIND_OPTIONS} onChange={(kind) => setProject({ kind })} />
        {project.kind === "villa" && (
          <Txt variant="small" muted>
            في الفيلا كل حيز بيبقى في دور، وتقدر تضيف السلم والواجهات والسطح.
          </Txt>
        )}
        {project.kind === "commercial" && (
          <Txt variant="small" muted>
            في المحل أو المكتب بتضيف صالة عرض أو مكتب (بسقف معلق وإنارة تجارية)، وواجهة زجاج بباب وصاج.
          </Txt>
        )}
      </View>

      {project.kind !== "villa" && (
        <Field label="الدور (اختياري)" value={project.floor} maxLength={30} placeholder="مثلاً: الدور الخامس" onChangeText={(floor) => setProject({ floor })} />
      )}

      <Stepper
        label={project.kind === "villa" ? "ارتفاع الدور" : "ارتفاع السقف"}
        display={`${formatDecimal(project.height)} m`}
        onDecrease={() => setProject({ height: stepHeight(project.height, -1) })}
        onIncrease={() => setProject({ height: stepHeight(project.height, 1) })}
        canDecrease={canStepHeight(project.height, -1)}
        canIncrease={canStepHeight(project.height, 1)}
      />

      <View style={{ gap: 8 }}>
        <Txt weight="bold">حالة الشقة</Txt>
        <ChipSelect label="حالة الشقة" value={project.status} options={STATUS_OPTIONS} onChange={(status) => setProject({ status })} />
      </View>

      <View style={{ gap: 8 }}>
        <Txt weight="bold">مستوى التشطيب الافتراضي</Txt>
        <ChipSelect label="مستوى التشطيب الافتراضي" value={project.level} options={LEVEL_OPTIONS} onChange={setLevel} />
        <Txt variant="small" muted>
          تغيير المستوى بيرجّع كل البنود للمنتج الافتراضي في المستوى الجديد.
        </Txt>
      </View>

      <View style={{ gap: 8 }}>
        <Txt weight="bold">بنود إضافية</Txt>
        <Txt variant="small" muted>
          البنود دي مش محسوبة غير لو اخترتها. شغّل اللي عايز تشتريه مع التشطيب.
        </Txt>
        {EXTRAS.map((x) => (
          <SwitchRow key={x} title={EXTRA_NAME[x]} description={EXTRA_HINT[x]} value={extras.includes(x)} onChange={(on) => toggleExtra(x, on)} />
        ))}
      </View>

      <FeedbackCard />

      <Card>
        <Txt variant="small" muted>
          بياناتك محفوظة على الموبايل ده بس. الأسعار وأسماء الموردين في النسخة دي افتراضية.
        </Txt>
      </Card>

      <Button title="ابدأ من الأول" variant="outline" onPress={() => setConfirmReset(true)} />

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} label="تأكيد البدء من الأول">
        <Txt variant="h2">تمسح الشقة وتبدأ من الأول؟</Txt>
        <Txt muted>كل الأحياز والاختيارات اللي عملتها هتتمسح من الموبايل، ومش هتقدر ترجّعها.</Txt>
        <Button title="أيوه، امسح" variant="danger" onPress={reset} />
        <Button title="لأ، سيبها" variant="outline" onPress={() => setConfirmReset(false)} />
      </Sheet>
    </Screen>
  );
}
