import { StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { IconButton } from "./Icon";
import { Txt, ltr } from "./Txt";

/** خانة رقم بزرارين + و − (زي الموقع: من غير كيبورد) */
export function Stepper({
  label,
  display,
  onIncrease,
  onDecrease,
  canIncrease = true,
  canDecrease = true,
}: {
  label: string;
  display: string;
  onIncrease: () => void;
  onDecrease: () => void;
  canIncrease?: boolean;
  canDecrease?: boolean;
}) {
  const c = useColors();
  return (
    <View style={[styles.box, { backgroundColor: c.card, borderColor: c.line }]}>
      <Txt weight="medium" style={styles.label}>
        {label}
      </Txt>
      <View style={styles.controls}>
        <IconButton icon="add" label={`زوّد ${label}`} onPress={onIncrease} disabled={!canIncrease} />
        <Txt weight="bold" style={styles.value} accessibilityLiveRegion="polite">
          {ltr(display)}
        </Txt>
        <IconButton icon="remove" label={`قلّل ${label}`} onPress={onDecrease} disabled={!canDecrease} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderRadius: 16, padding: 10, paddingRight: 14, gap: 10 },
  label: { flexShrink: 1 },
  controls: { flexDirection: "row", alignItems: "center", gap: 6 },
  value: { minWidth: 64, textAlign: "center", fontSize: 17 },
});
