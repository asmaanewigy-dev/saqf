import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Txt } from "./Txt";

/** اختيار واحد من كذا اختيار (زي ChipSelect في الموقع) */
export function ChipSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.row} role="radiogroup" accessibilityLabel={label}>
      {options.map(([v, text]) => (
        <Chip key={v} label={text} pressed={v === value} onPress={() => onChange(v)} radio />
      ))}
    </View>
  );
}

export function Chip({ label, pressed, onPress, radio }: { label: string; pressed: boolean; onPress: () => void; radio?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      role={radio ? "radio" : "button"}
      accessibilityRole={radio ? "radio" : "button"}
      accessibilityState={radio ? { checked: pressed } : { selected: pressed }}
      aria-checked={radio ? pressed : undefined}
      aria-pressed={radio ? undefined : pressed}
      onPress={onPress}
      style={({ pressed: down }) => [
        styles.chip,
        { backgroundColor: pressed ? c.strong : c.card, borderColor: pressed ? c.strong : c.line, opacity: down ? 0.8 : 1 },
      ]}
    >
      <Txt weight="medium" style={{ color: pressed ? c.strongText : c.text }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export const ChipRow = View;

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 42, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, justifyContent: "center" },
});
