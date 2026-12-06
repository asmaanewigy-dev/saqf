import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/theme";

/** شاشة بخلفية سقف ومحتوى بيتعمله scroll */
export function Screen({ children, top, footer }: { children: ReactNode; top?: ReactNode; footer?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { backgroundColor: c.ground }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {top}
        <View style={[styles.body, !top && { paddingTop: insets.top + 12 }]}>{children}</View>
      </ScrollView>
      {footer ? <View style={[styles.footer, { backgroundColor: c.ground, borderColor: c.line, paddingBottom: insets.bottom + 12 }]}>{footer}</View> : null}
    </View>
  );
}

/** الجزء الغامق فوق الشاشة (زي الـ hero في الموقع) */
export function Hero({ children }: { children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return <View style={[styles.hero, { backgroundColor: c.hero, paddingTop: insets.top + 12 }]}>{children}</View>;
}

export function Row({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: 16, gap: 14 },
  hero: { padding: 18, paddingBottom: 22, gap: 10, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
});
