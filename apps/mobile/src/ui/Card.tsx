import { View, type ViewProps } from "react-native";
import { useColors } from "@/theme";

export function Card({ style, ...rest }: ViewProps) {
  const c = useColors();
  return <View {...rest} style={[{ backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: c.line }, style]} />;
}
