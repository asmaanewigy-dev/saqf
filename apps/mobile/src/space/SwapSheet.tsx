import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { itemsFor, priceItem, TIER_NAME, totals, usableBudget, type ItemKey, type Space, type Tier } from "@saqf/engine";
import { formatDecimal, formatInt } from "@saqf/shared/format";
import { useCatalog } from "@/state/catalog";
import { useFlat } from "@/state/flat";
import { useColors } from "@/theme";
import { Button, Row, Sheet, Txt, ltr, useToast } from "@/ui";
import { Swatch } from "./Swatch";

/**
 * تغيير الخامة لبند في حيز: كل اختيار بيورّي إجمالي الشقة الجديد مقابل السقف،
 * والتغيير بيتحفظ بس لما المستخدم يعتمد (زي الموقع).
 */
export function SwapSheet({ space, itemKey, onClose }: { space: Space; itemKey: ItemKey | null; onClose: () => void }) {
  const { catalog } = useCatalog();
  return (
    <Sheet open={itemKey !== null} onClose={onClose} label={itemKey ? catalog[itemKey].name : ""}>
      {itemKey && <SwapContent key={itemKey} space={space} itemKey={itemKey} onClose={onClose} />}
    </Sheet>
  );
}

function SwapContent({ space, itemKey, onClose }: { space: Space; itemKey: ItemKey; onClose: () => void }) {
  const { flat, update } = useFlat();
  const { catalog, suppliers } = useCatalog();
  const toast = useToast();
  const c = useColors();
  const item = flat ? itemsFor(space, flat.project).find((i) => i.key === itemKey) : undefined;
  const current = flat && item ? priceItem(space, item, flat.project.level, { catalog }) : undefined;
  const [pick, setPick] = useState<Tier | undefined>(current?.opt.tier);
  if (!flat || !item || !current || !pick) return null;
  const { project, spaces, quotes } = flat;
  const cat = catalog[itemKey];

  const house = totals(
    spaces.map((sp) => (sp.id === space.id ? { ...sp, sel: { ...sp.sel, [itemKey]: pick } } : sp)),
    project,
    quotes,
    catalog,
  ).total;
  const cap = usableBudget(project);

  const confirm = () => {
    update((f) => ({ ...f, spaces: f.spaces.map((sp) => (sp.id === space.id ? { ...sp, sel: { ...sp.sel, [itemKey]: pick } } : sp)) }));
    if (pick !== current.opt.tier) toast("اتغيّر المنتج");
    onClose();
  };

  return (
    <>
      <Txt variant="small" muted>
        {space.name} · {ltr(formatDecimal(item.net))} {cat.unit}
      </Txt>
      <Txt variant="h2" role="heading">
        {cat.name}
      </Txt>
      <View style={[styles.house, { backgroundColor: c.hero }]} accessibilityLiveRegion="polite">
        <Txt variant="small" style={{ color: c.heroMuted }}>
          إجمالي الشقة بالاختيار ده
        </Txt>
        <Txt variant="h2" style={{ color: c.heroText }}>
          {ltr(formatInt(house))} ج.م
        </Txt>
        <Txt variant="small" style={{ color: house > cap ? c.yellow : c.heroMuted }}>
          {house > cap ? "فوق السقف بـ " : "تحت السقف بـ "}
          {ltr(formatInt(Math.abs(house - cap)))}
        </Txt>
      </View>

      <View role="radiogroup" accessibilityLabel="الاختيارات" style={{ gap: 8 }}>
        {cat.options.map((o) => {
          const priced = priceItem(space, item, project.level, { tier: o.tier, catalog });
          const delta = priced.total - current.total;
          const on = o.tier === pick;
          return (
            <Pressable
              key={o.tier}
              role="radio"
              accessibilityRole="radio"
              aria-checked={on}
              accessibilityState={{ checked: on }}
              onPress={() => setPick(o.tier)}
              style={[styles.opt, { backgroundColor: c.card, borderColor: on ? c.blue : c.line }]}
            >
              <Swatch option={o} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row>
                  <Txt weight="bold" style={{ flex: 1 }}>
                    {o.name}
                  </Txt>
                  <Txt weight="bold">{ltr(formatInt(priced.total))}</Txt>
                </Row>
                <Row>
                  <Txt variant="small" muted style={{ flex: 1 }}>
                    {ltr(formatInt(o.price))} ج.م/{cat.unit} · {suppliers[o.sup]?.name ?? o.sup}
                  </Txt>
                  {o.tier === current.opt.tier ? (
                    <Txt variant="small" muted>
                      الحالي
                    </Txt>
                  ) : (
                    <Txt variant="small" weight="bold" style={{ color: delta < 0 ? c.good : c.bad }}>
                      {ltr(`${delta < 0 ? "−" : "+"}${formatInt(Math.abs(delta))}`)}
                    </Txt>
                  )}
                </Row>
                <Txt variant="small" muted>
                  {TIER_NAME[o.tier]}
                  {o.available === false ? " · مش متوفر دلوقتي" : ""}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Button title="اعتمد الاختيار" variant="strong" onPress={confirm} />
      <Button title="إلغاء" variant="outline" onPress={onClose} />
    </>
  );
}

const styles = StyleSheet.create({
  house: { borderRadius: 16, padding: 14, gap: 2 },
  opt: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 2, borderRadius: 16, padding: 12 },
});
