import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet } from "react-native";
import { useColors } from "@/theme";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const c = useColors();
  return <Ionicons name={name} size={size} color={color ?? c.text} />;
}

/** زرار أيقونة مربع (رجوع، تعديل، إغلاق) */
export function IconButton({ icon, label, onPress, onHero, disabled }: { icon: IconName; label: string; onPress: () => void; onHero?: boolean; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      role="button"
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.btn,
        { borderColor: onHero ? c.heroLine : c.line, backgroundColor: onHero ? "transparent" : c.card, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} color={onHero ? c.heroText : c.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});
