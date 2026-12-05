import type { ProductOption } from "@saqf/engine";
import s from "./room.module.css";

/** مربع بيوضّح شكل البلاط (لونه ومقاس البلاطة). مش بيظهر للبنود اللي ملهاش شكل. */
export function Swatch({ option, size = 40 }: { option: ProductOption; size?: number }) {
  if (!option.swatch) return null;
  return (
    <span
      className={s.swatch}
      aria-hidden="true"
      style={{ backgroundColor: option.swatch.color, backgroundSize: option.swatch.size, width: size, height: size }}
    />
  );
}
