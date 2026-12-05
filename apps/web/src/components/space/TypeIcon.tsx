import s from "./space.module.css";

/** أيقونة نوع الحيز: مربع بسقف أصفر ورسمة بسيطة جواه */
export function TypeIcon({ glyph }: { glyph: string }) {
  return (
    <svg width="44" height="34" viewBox="0 0 44 34" aria-hidden="true" fill="none" strokeWidth="2">
      <rect x="2" y="3" width="40" height="28" />
      <line className={s.ceil} x1="14" y1="3" x2="30" y2="3" strokeWidth="3" />
      <path d={glyph} strokeWidth="1.5" />
    </svg>
  );
}
