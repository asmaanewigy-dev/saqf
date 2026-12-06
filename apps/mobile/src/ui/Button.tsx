import { ActivityIndicator, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useColors } from "@/theme";
import { Txt } from "./Txt";

type Variant = "blue" | "strong" | "outline" | "danger" | "yellow";

/** زرار سقف (نفس ألوان الموقع) */
export function Button({
  title,
  variant = "blue",
  size = "md",
  style,
  busy,
  disabled,
  onHero,
  ...rest
}: Omit<PressableProps, "style" | "children"> & {
  title: string;
  variant?: Variant;
  size?: "md" | "sm";
  style?: StyleProp<ViewStyle>;
  busy?: boolean;
  /** لون الكلام والحدود لو الزرار على خلفية غامقة */
  onHero?: boolean;
}) {
  const c = useColors();
  const look: Record<Variant, { bg: string; fg: string; border: string }> = {
    blue: { bg: c.blue, fg: "#ffffff", border: c.blue },
    strong: { bg: c.strong, fg: c.strongText, border: c.strong },
    yellow: { bg: c.yellow, fg: c.yellowInk, border: c.yellow },
    outline: { bg: "transparent", fg: onHero ? c.heroText : c.text, border: onHero ? c.heroLine : c.line },
    danger: { bg: c.badBg, fg: c.bad, border: c.badBg },
  };
  const l = look[variant];
  return (
    <Pressable
      role="button"
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? title}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.btn,
        size === "sm" && styles.sm,
        { backgroundColor: l.bg, borderColor: l.border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
      {...rest}
    >
      {busy ? (
        <ActivityIndicator color={l.fg} />
      ) : (
        <Txt weight="bold" variant={size === "sm" ? "small" : "body"} style={{ color: l.fg, textAlign: "center" }}>
          {title}
        </Txt>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 50, borderRadius: 14, borderWidth: 1.5, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  sm: { minHeight: 38, borderRadius: 10, paddingHorizontal: 14 },
});
