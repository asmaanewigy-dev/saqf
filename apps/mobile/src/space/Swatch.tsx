import { View } from "react-native";
import type { ProductOption } from "@saqf/engine";
import { useColors } from "@/theme";

/** مربع صغير بلون المنتج (لو ليه لون في الكتالوج) */
export function Swatch({ option, size = 40 }: { option: Pick<ProductOption, "swatch" | "tier">; size?: number }) {
  const c = useColors();
  const fallback = { eco: c.soft, mid: c.blueSoft, lux: c.yellowSoft }[option.tier];
  return <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: option.swatch?.color ?? fallback, borderWidth: 1, borderColor: c.line }} />;
}
