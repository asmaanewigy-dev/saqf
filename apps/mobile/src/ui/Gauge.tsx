import { StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Txt } from "./Txt";

/**
 * شريط التكلفة مقابل السقف: كل حيز بلونه، وعلامة صفرا عند السقف (زي الموقع).
 * كله بـ flex row (مش position)، عشان يمشي من اليمين على الموبايل والمتصفح بنفس الشكل.
 */
export function Gauge({ total, cap, parts }: { total: number; cap: number; parts: { value: number; color: string }[] }) {
  const c = useColors();
  const scale = Math.max(total, cap, 1) * 1.08;
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / scale) * 100)).toFixed(2)}%` as const;
  return (
    <View style={styles.wrap} role="img" accessibilityLabel="التكلفة مقابل السقف">
      <View style={[styles.track, { backgroundColor: "rgba(255,255,255,0.12)" }]}>
        {parts.map((p, i) => (
          <View key={i} style={{ width: pct(p.value), backgroundColor: p.color, height: "100%" }} />
        ))}
      </View>
      <View style={styles.layer} pointerEvents="none">
        <View style={{ width: pct(cap) }} />
        <View style={{ alignItems: "center", marginStart: -16, width: 32 }}>
          <View style={[styles.mark, { backgroundColor: c.yellow }]} />
        </View>
      </View>
      <View style={[styles.layer, { top: 26 }]} pointerEvents="none">
        <View style={{ width: pct(cap) }} />
        <Txt variant="small" style={{ color: c.yellow, marginStart: -24 }}>
          السقف
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 50, marginTop: 6 },
  track: { height: 16, borderRadius: 6, overflow: "hidden", flexDirection: "row", marginTop: 4 },
  layer: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row" },
  mark: { width: 3, height: 24, borderRadius: 2 },
});
