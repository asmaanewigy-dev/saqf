import { StyleSheet, View } from "react-native";
import { priceStatus, spaceLines, todayIso, totals, validUntil } from "@saqf/engine";
import { estimateNotes, flatMeta } from "@saqf/shared/estimate";
import { formatDecimal, formatInt } from "@saqf/shared/format";
import { groupSpaces, spaceWhere } from "@saqf/shared/spaceTypes";
import { useCatalog } from "@/state/catalog";
import { useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { Card, FeedbackCard, Row, Screen, Txt, ltr } from "@/ui";

/** المقايسة: كل بند بكميته وسعره ومورده، والملخص والافتراضات */
export default function Estimate() {
  const { flat } = useFlat();
  const { catalog, suppliers } = useCatalog();
  const c = useColors();
  if (!flat) return null;
  const { project, spaces, quotes } = flat;
  const t = totals(spaces, project, quotes, catalog);
  const today = todayIso();

  return (
    <Screen>
      <View>
        <Txt variant="title" role="heading">
          مقايسة {project.name}
        </Txt>
        <Txt variant="small" muted>
          {flatMeta(project)}
        </Txt>
      </View>

      {spaces.length === 0 && <Txt muted>لسه مفيش أحياز في المقايسة.</Txt>}

      {groupSpaces(spaces, project.kind)
        .flatMap((g) => g.spaces)
        .map((sp) => {
          const lines = spaceLines(sp, project, catalog);
          const sum = lines.reduce((acc, l) => acc + l.total, 0);
          const where = spaceWhere(sp, project.kind);
          return (
            <Card key={sp.id} style={{ gap: 0, paddingVertical: 8 }}>
              <Row style={{ paddingVertical: 6 }}>
                <View style={{ flex: 1 }}>
                  <Txt variant="h3" weight="bold">
                    {sp.name}
                  </Txt>
                  <Txt variant="small" muted>
                    {where ? `${where} · ` : ""}
                    {ltr(`${sp.L} × ${sp.W}`)} م
                  </Txt>
                </View>
                <Txt weight="bold">{ltr(formatInt(sum))}</Txt>
              </Row>
              {lines.map((l) => {
                const status = priceStatus(l.opt, today);
                return (
                  <View key={l.key} style={[styles.line, { borderColor: c.line }]}>
                    <Row>
                      <Txt weight="medium" style={{ flex: 1 }}>
                        {l.cat.name}
                      </Txt>
                      <Txt weight="bold">{ltr(formatInt(l.total))}</Txt>
                    </Row>
                    <Txt variant="small" muted>
                      {l.opt.name} · {suppliers[l.opt.sup]?.name ?? l.opt.sup}
                    </Txt>
                    <Txt variant="small" muted>
                      صافي {ltr(formatDecimal(l.net))} · شراء {ltr(formatDecimal(l.purchase))} {l.cat.unit} × {ltr(formatInt(l.opt.price))}
                    </Txt>
                    {status !== "fresh" && (
                      <Txt variant="small" style={{ color: status === "stale" ? c.bad : c.text }}>
                        {status === "stale" ? "السعر عدّى صلاحيته" : "السعر صالح لحد"} {ltr(validUntil(l.opt))}
                      </Txt>
                    )}
                  </View>
                );
              })}
            </Card>
          );
        })}

      <Card accessibilityLabel="ملخص المقايسة">
        <Row>
          <Txt muted>خامات</Txt>
          <Txt>{ltr(formatInt(t.material))}</Txt>
        </Row>
        <Row>
          <Txt muted>مصنعية</Txt>
          <Txt>{ltr(formatInt(t.labor))}</Txt>
        </Row>
        <Row>
          <Txt muted>نقل وتحميل ومخلفات (2٪)</Txt>
          <Txt>{ltr(formatInt(t.transport))}</Txt>
        </Row>
        {t.quoteAdj !== 0 && (
          <Row>
            <Txt muted>فرق العروض المؤكدة</Txt>
            <Txt style={{ color: t.quoteAdj < 0 ? c.good : c.bad }}>{ltr(`${t.quoteAdj < 0 ? "−" : "+"}${formatInt(Math.abs(t.quoteAdj))}`)}</Txt>
          </Row>
        )}
        <Row style={[styles.grand, { borderColor: c.line }]}>
          <Txt variant="h2">الإجمالي</Txt>
          <Txt variant="h2">{ltr(formatInt(t.total))} ج.م</Txt>
        </Row>
      </Card>

      <Card>
        <Txt weight="bold">الافتراضات والاستثناءات</Txt>
        {estimateNotes(project.extras).map((n) => (
          <Txt key={n} variant="small" muted>
            • {n}
          </Txt>
        ))}
      </Card>

      <FeedbackCard title="المقايسة دي فادتك؟" lead="قولنا لو فيه بند ناقص أو رقم مش منطقي، أو حاجة مش فاهمها." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { borderTopWidth: 1, paddingVertical: 8, gap: 1 },
  grand: { borderTopWidth: 1, paddingTop: 10 },
});
