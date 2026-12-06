import { Text, type TextProps } from "react-native";
import { FONT, useColors } from "@/theme";

type Variant = "body" | "title" | "h2" | "h3" | "small" | "big";

const SIZE: Record<Variant, { fontSize: number; lineHeight: number }> = {
  big: { fontSize: 38, lineHeight: 50 },
  title: { fontSize: 24, lineHeight: 34 },
  h2: { fontSize: 18, lineHeight: 27 },
  h3: { fontSize: 15, lineHeight: 23 },
  body: { fontSize: 15, lineHeight: 24 },
  small: { fontSize: 13, lineHeight: 20 },
};

/** نص عربي بخط سقف. العناوين بخط Alexandria */
export function Txt({
  variant = "body",
  weight,
  muted,
  color,
  style,
  ...rest
}: TextProps & { variant?: Variant; weight?: "medium" | "bold"; muted?: boolean; color?: string }) {
  const c = useColors();
  const display = variant === "title" || variant === "h2" || variant === "big";
  const fontFamily = display ? FONT.display : weight === "bold" ? FONT.bold : weight === "medium" ? FONT.medium : FONT.body;
  return (
    <Text
      {...rest}
      style={[{ fontFamily, color: color ?? (muted ? c.muted : c.text), writingDirection: "rtl", textAlign: "right" }, SIZE[variant], style]}
    />
  );
}

/** رقم أو مقاس جوه نص عربي: بيتعرض من الشمال لليمين من غير ما يتلخبط */
export const ltr = (s: string | number) => `⁦${s}⁩`;
