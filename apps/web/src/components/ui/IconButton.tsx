import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";
import s from "./ui.module.css";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: IconName;
  /** وصف للزرار لقارئ الشاشة، لأن مفيش نص ظاهر */
  label: string;
  onHero?: boolean;
}

export function IconButton({ icon, label, onHero, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={[s.iconBtn, onHero && s.onHero, className].filter(Boolean).join(" ")}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}
