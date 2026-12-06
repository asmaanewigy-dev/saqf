import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Txt } from "./Txt";

/** سطر فيه عنوان ووصف ومفتاح تشغيل */
export function SwitchRow({ title, description, value, onChange }: { title: string; description?: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <Pressable
      role="switch"
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityState={{ checked: value }}
      aria-checked={value}
      onPress={() => onChange(!value)}
      style={[styles.row, { backgroundColor: c.card, borderColor: c.line }]}
    >
      <View style={styles.text}>
        <Txt weight="bold">{title}</Txt>
        {description ? (
          <Txt variant="small" muted>
            {description}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.track, { backgroundColor: value ? c.blue : c.line, justifyContent: value ? "flex-end" : "flex-start" }]}>
        <View style={styles.thumb} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  text: { flex: 1, gap: 2 },
  // مفتاح مرسوم بـ flex: "شغّال" يبقى الدايرة ناحية الشمال (آخر السطر في العربي)
  track: { width: 50, height: 30, borderRadius: 15, padding: 3, flexDirection: "row" },
  thumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#ffffff" },
});
