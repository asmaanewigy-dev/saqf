import { Icon } from "./Icon";
import s from "./ui.module.css";

interface StepperProps {
  label: string;
  /** القيمة زي ما هتظهر، مثلاً "4.00 m" */
  display: string;
  onDecrease: () => void;
  onIncrease: () => void;
  canDecrease?: boolean;
  canIncrease?: boolean;
}

/** عداد بزرارين − و + (للأبعاد والأبواب والشبابيك والارتفاع) */
export function Stepper({ label, display, onDecrease, onIncrease, canDecrease = true, canIncrease = true }: StepperProps) {
  return (
    <div className={s.stepper}>
      <span className={s.stepperLabel}>{label}</span>
      <button type="button" onClick={onDecrease} disabled={!canDecrease} aria-label={`قلّل ${label}`}>
        <Icon name="minus" />
      </button>
      <output className="n" aria-live="polite" aria-label={label}>
        {display}
      </output>
      <button type="button" onClick={onIncrease} disabled={!canIncrease} aria-label={`زوّد ${label}`}>
        <Icon name="plus" />
      </button>
    </div>
  );
}
