import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { FONT, useColors } from "@/theme";
import { Txt } from "./Txt";

/** خانة نص بعنوان ورسالة خطأ */
export function Field({ label, error, style, ...rest }: TextInputProps & { label: string; error?: string | null }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Txt weight="bold">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        aria-invalid={!!error}
        placeholderTextColor={c.muted}
        {...rest}
        style={[styles.input, { backgroundColor: c.card, borderColor: error ? c.bad : c.line, color: c.text, fontFamily: FONT.body }, style]}
      />
      {error ? (
        <Txt variant="small" style={{ color: c.bad }} role="alert">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 50, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, fontSize: 16, textAlign: "right", writingDirection: "rtl" },
});
