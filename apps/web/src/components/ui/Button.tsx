import type { ButtonHTMLAttributes } from "react";
import s from "./ui.module.css";

export type ButtonVariant = "yellow" | "blue" | "strong" | "outline" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  /** فوق خلفية كحلي (hero) */
  onHero?: boolean;
}

export function Button({ variant = "blue", size = "md", onHero, className, type = "button", ...rest }: ButtonProps) {
  const cls = [s.btn, s[variant], size === "sm" && s.sm, onHero && s.onHero, className].filter(Boolean).join(" ");
  return <button type={type} className={cls} {...rest} />;
}
