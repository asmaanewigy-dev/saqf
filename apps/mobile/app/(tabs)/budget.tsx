import { StyleSheet, View } from "react-native";
import { applySaving, savings, totals, usableBudget, type Saving } from "@saqf/engine";
import { BUDGET_QUICK, canStepBudget, quickLabel, stepBudget } from "@saqf/shared/budget";
import { formatInt } from "@saqf/shared/format";
import { useCatalog } from "@/state/catalog";
import { useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { Button, Card, Chip, Hero, IconButton, Row, Screen, SwitchRow, Txt, ltr, useToast } from "@/ui";

/** سقف الميزانية والبدائل الأرخص */
export default function Budget() {
  const { flat, update } = useFlat();
  const { catalog } = useCatalog();
  const toast = useToast();
  const c = useColors();
  if (!flat) return null;
  const { project, spaces, quotes } = flat;
  const t = totals(spaces, project, quotes, catalog);
  const cap = usableBudget(project);
  const gap = t.total - cap;
  const list = savings(spaces, project, { catalog });
  const hasFree = spaces.some((sp) => !sp.keep);

  const setBudget = (budget: number) => update((f) => ({ ...f, project: { ...f.project, budget } }));
  const toggleKeep = (id: string) => update((f) => ({ ...f, spaces: f.spaces.map((sp) => (sp.id === id ? { ...sp, keep: !sp.keep } : sp)) }));
  const apply = (sv: Saving) => {
    update((f) => ({ ...f, spaces: applySaving(f.spaces, sv) }));
    toast(`وفّرت ${formatInt(sv.save)} ج.م`);
  };

  return (
    <Screen
      top={
        <Hero>
          <Txt variant="title" style={{ color: c.heroText }} role="heading">
            سقف ميزانيتك
          </Txt>
          <Txt variant="small" style={{ color: c.heroMuted }}>
            أقصى مبلغ للتشطيب، من غير الفرش والأجهزة.
          </Txt>
          <Row style={{ marginTop: 6 }}>
            <IconButton icon="add" label="زوّد 10,000" onHero disabled={!canStepBudget(project.budget, 1)} onPress={() => setBudget(stepBudget(project.budget, 1))} />
            <View style={{ alignItems: "center" }} accessibilityLiveRegion="polite">
              <Txt variant="big" style={{ color: c.heroText, textAlign: "center" }}>
                {ltr(formatInt(project.budget))}
              </Txt>
              <Txt variant="small" style={{ color: c.heroMuted }}>
                جنيه مصري
              </Txt>
            </View>
            <IconButton icon="remove" label="قلّل 10,000" onHero disabled={!canStepBudget(project.budget, -1)} onPress={() => setBudget(stepBudget(project.budget, -1))} />
          </Row>
          <View style={styles.quick}>
            {BUDGET_QUICK.map((v) => {
              const on = project.budget === v;
              return (
                <Button
                  key={v}
                  title={quickLabel(v)}
                  size="sm"
                  variant={on ? "yellow" : "outline"}
                  aria-pressed={on}
                  onHero
                  onPress={() => setBudget(v)}
                />
              );
            })}
          </View>
        </Hero>
      }
    >
      <Card>
        <Row>
          <Txt muted>تقدير الشقة الحالي</Txt>
          <Txt weight="bold">{ltr(formatInt(t.total))} ج.م</Txt>
        </Row>
        <Row>
          <Txt muted>{project.reserve ? "المتاح بعد الاحتياطي" : "المتاح للتشطيب"}</Txt>
          <Txt weight="bold">{ltr(formatInt(cap))} ج.م</Txt>
        </Row>
        <Txt weight="bold" style={{ color: gap > 0 ? c.bad : c.good }}>
          {gap > 0 ? `محتاج توفّر ${ltr(formatInt(gap))}` : `تمام، فاضلك ${ltr(formatInt(-gap))} تحت السقف`}
        </Txt>
      </Card>

      <SwitchRow
        title="سيب 5٪ احتياطي للمفاجآت"
        description="شروخ، زيادة أسعار، أو بند اتنسى"
        value={project.reserve}
        onChange={(reserve) => update((f) => ({ ...f, project: { ...f.project, reserve } }))}
      />

      {spaces.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt variant="h2" role="heading">
            متلمسش دول وأنت بتوفّر
          </Txt>
          <Txt variant="small" muted>
            البدائل الأرخص هتتقترح في باقي الأحياز بس.
          </Txt>
          <View style={styles.chips}>
            {spaces.map((sp) => (
              <Chip key={sp.id} label={sp.name} pressed={sp.keep} onPress={() => toggleKeep(sp.id)} />
            ))}
          </View>
        </View>
      )}

      <Card>
        <Txt variant="h2" role="heading">
          بدائل توفّر من غير ما تغيّر الشكل العام
        </Txt>
        {list.length ? (
          list.map((sv) => (
            <View key={`${sv.spaceId}-${sv.key}`} style={[styles.sv, { borderColor: c.line }]}>
              <View style={{ flex: 1 }}>
                <Txt weight="bold">
                  {sv.spaceName}: {catalog[sv.key].name}
                </Txt>
                <Txt variant="small" muted>
                  {sv.from} ← {sv.toName}
                </Txt>
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <Txt weight="bold" style={{ color: c.good }}>
                  {ltr(`−${formatInt(sv.save)}`)}
                </Txt>
                <Button title="طبّق" size="sm" variant="outline" accessibilityLabel={`طبّق: ${sv.spaceName} ${catalog[sv.key].name}`} onPress={() => apply(sv)} />
              </View>
            </View>
          ))
        ) : (
          <Txt muted>
            {spaces.length === 0
              ? "لسه مفيش أحياز. أضف أول حيز وإحنا هنقترح بدائل."
              : hasFree
                ? "كل البنود في الأحياز المفتوحة على المستوى الاقتصادي بالفعل."
                : "كل الأحياز محمية. افتح حيز واحد على الأقل عشان نقترح بدائل."}
          </Txt>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sv: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, paddingTop: 10 },
});
