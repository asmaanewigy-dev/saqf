import { StyleSheet, View } from "react-native";
import type { Space } from "@saqf/engine";
import { useColors } from "@/theme";
import { Txt, ltr } from "./Txt";

/** مسقط بسيط للحيز: مستطيل بنسبة الطول للعرض، مع المقاسات */
export function Plan({ space, width, height, withDims, onHero }: { space: Pick<Space, "L" | "W">; width: number; height: number; withDims?: boolean; onHero?: boolean }) {
  const c = useColors();
  const pad = withDims ? 30 : 4;
  const s = Math.min((width - pad * 2) / space.L, (height - pad * 2) / space.W);
  const w = Math.max(8, space.L * s);
  const h = Math.max(8, space.W * s);
  const ink = onHero ? c.heroText : c.blue;
  const room = <View style={[styles.room, { width: w, height: h, borderColor: ink, backgroundColor: onHero ? "rgba(255,255,255,0.08)" : c.blueSoft }]} />;
  if (!withDims) {
    return (
      <View style={{ width, height, alignItems: "center", justifyContent: "center" }} role="img" accessibilityLabel={`مسقط ${space.L} في ${space.W} متر`}>
        {room}
      </View>
    );
  }
  const dim = onHero ? c.heroMuted : c.muted;
  return (
    <View style={{ width, height, alignItems: "center", justifyContent: "center", gap: 2 }} role="img" accessibilityLabel={`مسقط ${space.L} في ${space.W} متر`}>
      <Txt variant="small" style={{ color: dim, textAlign: "center" }}>
        {ltr(`${space.L} m`)}
      </Txt>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {room}
        <Txt variant="small" style={{ color: dim }}>
          {ltr(`${space.W} m`)}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { borderWidth: 3, borderRadius: 3 },
});
