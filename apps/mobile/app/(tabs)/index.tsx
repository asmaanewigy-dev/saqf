import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { OUTDOOR_TYPES, savings, spaceTotal, stalePrices, todayIso, totals, unavailableChoices, usableBudget } from "@saqf/engine";
import { formatDecimal, formatInt } from "@saqf/shared/format";
import { forKind, groupSpaces } from "@saqf/shared/spaceTypes";
import { useCatalog } from "@/state/catalog";
import { useFlat } from "@/state/flat";
import { rampColor, useColors } from "@/theme";
import { Alert, Button, Gauge, Hero, IconButton, Plan, Row, Screen, Txt, ltr } from "@/ui";

/** شاشة الشقة الرئيسية: التكلفة مقابل السقف والأحياز */
export default function Home() {
  const { flat } = useFlat();
  const { catalog } = useCatalog();
  const c = useColors();
  if (!flat) return null;
  const { project, spaces, quotes } = flat;

  const t = totals(spaces, project, quotes, catalog);
  const cap = usableBudget(project);
  const diff = t.total - cap;
  const area = spaces.filter((sp) => !OUTDOOR_TYPES.includes(sp.type)).reduce((sum, sp) => sum + (sp.type === "stairs" ? 2 * sp.L * sp.W : sp.L * sp.W), 0);
  const ranked = spaces.map((sp) => ({ sp, value: spaceTotal(sp, project, catalog) })).sort((a, b) => b.value - a.value);
  const parts = [...ranked.map((r, i) => ({ value: r.value, color: rampColor(i) })), { value: t.transport + t.quoteAdj, color: "#FFFFFF" }];
  const suggestions = savings(spaces, project, { catalog });
  const top3 = suggestions.slice(0, 3).reduce((sum, x) => sum + x.save, 0);
  const meta = [project.floor, `${ltr(formatDecimal(area))} م²`, project.status === "brick" ? "طوب أحمر" : "محارة جاهزة"].filter(Boolean).join(" · ");
  const stale = stalePrices(spaces, project, todayIso(), catalog);
  const missing = unavailableChoices(spaces, project, catalog);
  const costOf = new Map(ranked.map((r) => [r.sp.id, r.value]));

  return (
    <Screen
      top={
        <Hero>
          <Row>
            <View style={{ flex: 1 }}>
              <Txt variant="small" style={{ color: c.heroMuted }}>
                {meta}
              </Txt>
              <Txt variant="title" style={{ color: c.heroText }} accessibilityRole="header" role="heading">
                {project.name}
              </Txt>
            </View>
            <IconButton icon="create-outline" label="إعدادات الشقة" onHero onPress={() => router.navigate("/settings")} />
          </Row>
          <Row>
            <Txt variant="small" style={{ color: c.heroMuted }}>
              التكلفة التقديرية {forKind(project.kind)}
            </Txt>
            <Pressable role="link" onPress={() => router.navigate("/budget")} hitSlop={8}>
              <Txt variant="small" weight="bold" style={{ color: c.yellow }}>
                عدّل السقف
              </Txt>
            </Pressable>
          </Row>
          <Txt variant="big" style={{ color: c.heroText }}>
            {ltr(formatInt(t.total))} <Txt style={{ color: c.heroMuted }}>ج.م</Txt>
          </Txt>
          <Gauge total={t.total} cap={cap} parts={parts} />
          {spaces.length > 0 && (
            <View style={styles.legend}>
              {ranked.slice(0, 4).map((r, i) => (
                <View key={r.sp.id} style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: rampColor(i) }]} />
                  <Txt variant="small" style={{ color: c.heroMuted }}>
                    {r.sp.name}
                  </Txt>
                </View>
              ))}
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: "#fff" }]} />
                <Txt variant="small" style={{ color: c.heroMuted }}>
                  نقل
                </Txt>
              </View>
            </View>
          )}
        </Hero>
      }
    >
      {diff > 0 ? (
        <Alert
          tone="warn"
          icon="trending-down"
          title={`فوق السقف بـ ${ltr(formatInt(diff))} ج.م`}
          text={suggestions.length ? `لقينا ${Math.min(3, suggestions.length)} بدائل توفّر ${ltr(formatInt(top3))}` : "افتح قفل حيز في الميزانية عشان نقترح بدائل"}
          onPress={() => router.navigate("/budget")}
        />
      ) : (
        <Alert
          tone="ok"
          icon="checkmark"
          title={`تحت السقف بـ ${ltr(formatInt(-diff))} ج.م`}
          text={project.reserve ? "ومعاك احتياطي 5٪ للمفاجآت" : "فكّر تسيب احتياطي للمفاجآت"}
        />
      )}

      {missing.length > 0 && (
        <Alert
          tone="bad"
          icon="close"
          title={missing.length === 1 ? "منتج اخترته مش متوفر دلوقتي" : `${ltr(missing.length)} منتجات اخترتها مش متوفرة دلوقتي`}
          text={`${missing.map((x) => `${x.item}: ${x.opt.name}`).join("، ")}. اختار بديل أو استنى المورد`}
          onPress={() => router.push(`/space/${missing[0]!.spaceIds[0]}`)}
        />
      )}

      {stale.length > 0 && (
        <Alert
          tone="warn"
          icon="time-outline"
          title={stale.length === 1 ? "سعر في تقديرك عدّى مدة صلاحيته" : `${ltr(stale.length)} من أسعار تقديرك عدّت مدة صلاحيتها`}
          text="التقدير ممكن يزيد أو يقل لحد ما الأسعار تتحدث."
          onPress={() => router.navigate("/estimate")}
        />
      )}

      <Row>
        <Txt variant="h2" role="heading">
          الأحياز
        </Txt>
        <Pressable role="link" onPress={() => router.push("/add")} hitSlop={8}>
          <Txt weight="bold" style={{ color: c.blue }}>
            + أضف حيز
          </Txt>
        </Pressable>
      </Row>

      {spaces.length === 0 ? (
        <View style={[styles.empty, { borderColor: c.line }]}>
          <Txt muted style={{ textAlign: "center" }}>
            لسه مفيش أحياز. ابدأ بأول غرفة في شقتك، وإحنا هنحسب البنود والتكلفة.
          </Txt>
          <Button title="أضف أول حيز" onPress={() => router.push("/add")} />
        </View>
      ) : (
        groupSpaces(spaces, project.kind).map((g) => (
          <View key={g.key} style={{ gap: 8 }}>
            {g.title && (
              <Row>
                <Txt variant="h3" weight="bold" muted>
                  {g.title}
                </Txt>
                <Txt variant="small" muted>
                  {ltr(formatInt(g.spaces.reduce((a, sp) => a + (costOf.get(sp.id) ?? 0), 0)))}
                </Txt>
              </Row>
            )}
            <View style={[styles.list, { backgroundColor: c.card, borderColor: c.line }]}>
              {g.spaces.map((sp, i) => (
                <Pressable
                  key={sp.id}
                  role="link"
                  accessibilityRole="link"
                  accessibilityLabel={`${sp.name}، ${formatInt(costOf.get(sp.id) ?? 0)} جنيه`}
                  onPress={() => router.push(`/space/${sp.id}`)}
                  style={({ pressed }) => [styles.row, i > 0 && { borderTopWidth: 1, borderColor: c.line }, pressed && { backgroundColor: c.soft }]}
                >
                  <Plan space={sp} width={56} height={44} />
                  <View style={{ flex: 1 }}>
                    <Txt weight="bold">{sp.name}</Txt>
                    <Txt variant="small" muted>
                      {ltr(`${sp.L} × ${sp.W}`)} م{sp.type === "stairs" ? "" : ` · ${ltr(formatDecimal(sp.L * sp.W))} م²`}
                      {sp.keep ? " · محمي" : ""}
                    </Txt>
                  </View>
                  <Txt weight="bold">{ltr(formatInt(costOf.get(sp.id) ?? 0))}</Txt>
                </Pressable>
              ))}
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderRadius: 18, padding: 20, gap: 14 },
  list: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
});
