import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { spaceTotal, TIER_NAME, totals, usableBudget, type Space } from "@saqf/engine";
import { formatDecimal, formatInt } from "@saqf/shared/format";
import { canStep, changeType, fieldLabel, limitsFor, nameError, stepField, type NumericField, type SpaceForm } from "@saqf/shared/spaceForm";
import { spaceStats } from "@saqf/shared/spaceStats";
import { hasStorey, SPACE_TYPES, STOREY_OPTIONS, typesFor } from "@saqf/shared/spaceTypes";
import { useCatalog } from "@/state/catalog";
import { useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { Button, ChipSelect, Field, Hero, IconButton, Plan, Row, Screen, Stepper, Txt, ltr } from "@/ui";

const FIELDS: NumericField[] = ["L", "W", "doors", "windows"];

/**
 * فورم الحيز: النوع والاسم (في الإضافة بس)، والدور، والأبعاد،
 * مع التكلفة اللحظية للحيز وللشقة كلها (زي DimsStep في الموقع).
 */
export function SpaceFormView({ form, onChange, onSave, editing }: { form: SpaceForm; onChange: (f: SpaceForm) => void; onSave: () => void; editing?: Space }) {
  const { flat } = useFlat();
  const { catalog } = useCatalog();
  const c = useColors();
  if (!flat) return null;
  const { project, spaces, quotes } = flat;

  const preview: Space = { id: editing?.id ?? "preview", sel: editing?.sel ?? {}, keep: editing?.keep ?? false, ...form, storey: form.storey ?? editing?.storey ?? 0 };
  const cost = spaceTotal(preview, project, catalog);
  const house = totals([...spaces.filter((sp) => sp.id !== editing?.id), preview], project, quotes, catalog).total;
  const cap = usableBudget(project);
  const error = nameError(form);

  return (
    <Screen
      top={
        <Hero>
          <Row>
            <IconButton icon="arrow-forward" label="رجوع" onHero onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
            <Txt variant="small" style={{ color: c.heroMuted }}>
              {editing ? "تعديل الأبعاد" : "حيز جديد"}
            </Txt>
            <View style={{ width: 44 }} />
          </Row>
          <Txt variant="title" style={{ color: c.heroText }} role="heading">
            {form.name || "الحيز"}
          </Txt>
          <Txt variant="small" style={{ color: c.heroMuted }}>
            المقاسات الداخلية من الحيطة للحيطة، بالمتر.
          </Txt>
          <View style={{ alignItems: "center" }}>
            <Plan space={form} width={300} height={150} withDims onHero />
          </View>
        </Hero>
      }
      footer={
        <>
          <Row>
            <Txt variant="small" muted>
              الحيز ده بالمستوى {TIER_NAME[project.level]}
            </Txt>
            <Txt weight="bold">{ltr(formatInt(cost))} ج.م</Txt>
          </Row>
          <Txt variant="small" muted accessibilityLiveRegion="polite">
            الشقة هتبقى {ltr(formatInt(house))} — {house > cap ? `فوق السقف بـ ${ltr(formatInt(house - cap))}` : `تحت السقف بـ ${ltr(formatInt(cap - house))}`}
          </Txt>
          <Button title={editing ? "احفظ الأبعاد" : "احفظ واختار الخامات"} variant="yellow" disabled={!!error} onPress={onSave} />
        </>
      }
    >
      {!editing && (
        <View style={{ gap: 8 }}>
          <Txt weight="bold">نوع الحيز</Txt>
          <View style={styles.types} role="radiogroup" accessibilityLabel="نوع الحيز">
            {typesFor(project.kind).map((t) => {
              const on = form.type === t;
              return (
                <Pressable
                  key={t}
                  role="radio"
                  accessibilityRole="radio"
                  aria-checked={on}
                  accessibilityState={{ checked: on }}
                  onPress={() => onChange(changeType(form, t))}
                  style={[styles.type, { backgroundColor: on ? c.blueSoft : c.card, borderColor: on ? c.blue : c.line }]}
                >
                  <Txt weight="bold">{SPACE_TYPES[t].name}</Txt>
                  <Txt variant="small" muted numberOfLines={1}>
                    {SPACE_TYPES[t].hint}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <Field label="اسم الحيز" value={form.name} maxLength={40} onChangeText={(name) => onChange({ ...form, name })} error={error} />
        </View>
      )}

      {hasStorey(project.kind, form.type) && (
        <View style={{ gap: 8 }}>
          <Txt weight="bold">{form.type === "stairs" ? "السلم طالع من" : "في أنهي دور؟"}</Txt>
          <ChipSelect label="الدور" value={String(form.storey ?? 0)} options={STOREY_OPTIONS} onChange={(v) => onChange({ ...form, storey: Number(v) })} />
        </View>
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

      <View style={[styles.stats, { backgroundColor: c.card, borderColor: c.line }]}>
        {spaceStats(preview, project.height).map(([k, v]) => (
          <View key={k} style={styles.stat}>
            <Txt variant="small" muted style={{ textAlign: "center" }}>
              {k}
            </Txt>
            <Txt weight="bold" style={{ textAlign: "center" }}>
              {ltr(v)}
            </Txt>
          </View>
        ))}
      </View>
      {form.type === "stairs" ? (
        <Txt variant="small" muted>
          عدد الدرج من ارتفاع الدور {ltr(formatDecimal(project.height))} م + 20 سم بلاطة، والدرجة 17 سم.
        </Txt>
      ) : form.type !== "facade" && form.type !== "roof" && form.type !== "storefront" ? (
        <Txt variant="small" muted>
          ارتفاع السقف {ltr(formatDecimal(project.height))} م من الإعدادات.
        </Txt>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  types: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  type: { width: "48%", flexGrow: 1, borderWidth: 1.5, borderRadius: 14, padding: 12 },
  stats: { flexDirection: "row", borderWidth: 1, borderRadius: 16, padding: 12 },
  stat: { flex: 1, gap: 2 },
});
