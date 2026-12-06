import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { geometry, priceStatus, spaceLines, TIER_NAME, todayIso, validUntil, type ItemKey } from "@saqf/engine";
import { formatDecimal, formatInt } from "@saqf/shared/format";
import { SPECIAL_STATS, spaceStats } from "@saqf/shared/spaceStats";
import { SPACE_TYPES, spaceWhere } from "@saqf/shared/spaceTypes";
import { NotFound } from "@/space/NotFound";
import { SwapSheet } from "@/space/SwapSheet";
import { Swatch } from "@/space/Swatch";
import { useCatalog } from "@/state/catalog";
import { useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { Button, Card, Hero, IconButton, Plan, Row, Screen, Sheet, Txt, ltr, useToast } from "@/ui";

/** شاشة الحيز: المسقط والبنود بالكميات والخامات */
export default function SpaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { flat, update } = useFlat();
  const { catalog, suppliers } = useCatalog();
  const toast = useToast();
  const c = useColors();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [swapKey, setSwapKey] = useState<ItemKey | null>(null);
  const space = flat?.spaces.find((sp) => sp.id === id);
  if (!flat || !space) return <NotFound />;

  const { project } = flat;
  const g = geometry(space, project.height);
  const lines = spaceLines(space, project, catalog);
  const total = lines.reduce((sum, l) => sum + l.total, 0);
  const wallTile = lines.find((l) => l.key === "wallTile");
  const today = todayIso();
  const where = spaceWhere(space, project.kind);
  const stats: [string, string][] = SPECIAL_STATS.includes(space.type)
    ? spaceStats(space, project.height).map(([k, v]) => [k, v.replace("m²", "م²").replace(/ m$/, " م")])
    : [
        ["أرضية", `${formatDecimal(g.A)} م²`],
        [wallTile ? "تكسية حوائط" : "حوائط صافي", `${formatDecimal(wallTile ? wallTile.net : g.wallsNet)} م²`],
        ["ارتفاع السقف", `${formatDecimal(g.H)} م`],
      ];

  const remove = () => {
    setConfirmDelete(false);
    update((f) => ({ ...f, spaces: f.spaces.filter((sp) => sp.id !== id) }));
    toast(`اتحذف ${space.name}`);
    router.replace("/");
  };

  return (
    <>
      <Screen
        top={
          <Hero>
            <Row>
              <IconButton icon="arrow-forward" label="رجوع للشقة" onHero onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
              <View style={{ flex: 1, alignItems: "center" }}>
                <Txt variant="h2" style={{ color: c.heroText, textAlign: "center" }} role="heading">
                  {space.name}
                </Txt>
                <Txt variant="small" style={{ color: c.heroMuted, textAlign: "center" }}>
                  {SPACE_TYPES[space.type].name}
                  {where ? ` · ${where}` : ""} · {ltr(lines.length)} بند{space.keep ? " · محمي" : ""}
                </Txt>
              </View>
              <IconButton icon="create-outline" label="تعديل الأبعاد" onHero onPress={() => router.push(`/space/${space.id}/dims`)} />
            </Row>
            <View style={{ alignItems: "center" }}>
              <Plan space={space} width={300} height={150} withDims onHero />
            </View>
            <View style={styles.stats}>
              {stats.map(([k, v]) => (
                <View key={k} style={{ flex: 1 }}>
                  <Txt variant="small" style={{ color: c.heroMuted, textAlign: "center" }}>
                    {k}
                  </Txt>
                  <Txt weight="bold" style={{ color: c.heroText, textAlign: "center" }}>
                    {ltr(v)}
                  </Txt>
                </View>
              ))}
            </View>
          </Hero>
        }
      >
        <Row>
          <Txt variant="h2" role="heading">
            البنود والخامات
          </Txt>
          <Txt weight="bold">{ltr(formatInt(total))} ج.م</Txt>
        </Row>

        {lines.map((l) => {
          const status = priceStatus(l.opt, today);
          return (
            <Card key={l.key}>
              <Row>
                <Txt weight="bold" style={{ flex: 1 }}>
                  {l.cat.name}
                </Txt>
                <Txt weight="bold">{ltr(formatInt(l.total))}</Txt>
              </Row>
              <Txt variant="small" muted>
                {ltr(formatDecimal(l.net))} {l.cat.unit}
                {l.cat.waste ? ` + هالك ${Math.round(l.cat.waste * 100)}٪` : ""}
                {l.packs ? ` = ${ltr(l.packs)} ${l.cat.packName}` : ""} · {l.basis}
              </Txt>
              <View style={styles.prod}>
                <Swatch option={l.opt} />
                <View style={{ flex: 1 }}>
                  <Txt weight="medium">
                    {l.opt.name} <Txt variant="small" muted>({TIER_NAME[l.opt.tier]})</Txt>
                  </Txt>
                  <Txt variant="small" muted>
                    {suppliers[l.opt.sup]?.name ?? l.opt.sup} · {ltr(formatInt(l.opt.price))} ج.م/{l.cat.unit}
                  </Txt>
                  {status !== "fresh" && (
                    <Txt variant="small" style={{ color: status === "stale" ? c.bad : c.text }}>
                      {status === "stale" ? "السعر عدّى صلاحيته" : "السعر صالح لحد"} {ltr(validUntil(l.opt))}
                    </Txt>
                  )}
                  {l.opt.available === false && (
                    <Txt variant="small" weight="bold" style={{ color: c.bad }}>
                      مش متوفر دلوقتي
                    </Txt>
                  )}
                </View>
                <Button title="غيّر" size="sm" accessibilityLabel={`غيّر ${l.cat.name}`} onPress={() => setSwapKey(l.key)} />
              </View>
            </Card>
          );
        })}

        {lines.length === 0 && <Txt muted>مفيش بنود للحيز ده بالمقاسات دي.</Txt>}

        <Button title="احذف الحيز ده" variant="danger" onPress={() => setConfirmDelete(true)} />
      </Screen>

      <SwapSheet space={space} itemKey={swapKey} onClose={() => setSwapKey(null)} />

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} label="تأكيد الحذف">
        <Txt variant="h2">تحذف {space.name}؟</Txt>
        <Txt muted>هتتشال بنوده من المقايسة، والشقة هتنزل {ltr(formatInt(total))} ج.م تقريبًا. مش هتقدر ترجّعه.</Txt>
        <Button title="أيوه، احذفه" variant="danger" onPress={remove} />
        <Button title="لأ، سيبه" variant="outline" onPress={() => setConfirmDelete(false)} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", gap: 8 },
  prod: { flexDirection: "row", alignItems: "center", gap: 10 },
});
