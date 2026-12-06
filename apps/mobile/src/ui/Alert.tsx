import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Icon, type IconName } from "./Icon";
import { Txt } from "./Txt";

/** صندوق تنبيه (فوق السقف، تحت السقف، منتج مش متوفر) */
export function Alert({ tone, icon, title, text, onPress }: { tone: "ok" | "warn" | "bad"; icon: IconName; title: string; text?: string; onPress?: () => void }) {
  const c = useColors();
  const look = { ok: { bg: c.goodBg, fg: c.good }, warn: { bg: c.yellowSoft, fg: c.text }, bad: { bg: c.badBg, fg: c.bad } }[tone];
  const body = (
    <>
      <View style={[styles.icon, { backgroundColor: c.card }]}>
        <Icon name={icon} color={look.fg} size={20} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="bold" style={{ color: look.fg }}>
          {title}
        </Txt>
        {text ? (
          <Txt variant="small" style={{ color: c.text }}>
            {text}
          </Txt>
        ) : null}
      </View>
      {onPress ? <Icon name="chevron-back" size={18} color={look.fg} /> : null}
    </>
  );
  const style = [styles.box, { backgroundColor: look.bg }];
  return onPress ? (
    <Pressable role="link" accessibilityRole="link" onPress={onPress} style={({ pressed }) => [style, { opacity: pressed ? 0.8 : 1 }]}>
      {body}
    </Pressable>
  ) : (
    <View style={style}>{body}</View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
