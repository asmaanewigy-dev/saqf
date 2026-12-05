import type { ReactNode } from "react";
import s from "./ui.module.css";

/** زرار اختيار بيتفعّل ويتلغي (زي "متلمسش دول" أو حالة الشقة) */
export function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={s.chip} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}

/** مجموعة chips */
export function Chips({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className={s.chips} role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** اختيار واحد من كذا قيمة، معمول من chips */
export function ChipSelect<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <Chips label={label}>
      {options.map(([v, text]) => (
        <Chip key={v} pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </Chip>
      ))}
    </Chips>
  );
}
