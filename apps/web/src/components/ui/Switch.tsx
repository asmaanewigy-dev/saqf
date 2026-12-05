import s from "./ui.module.css";

/** صف فيه عنوان ووصف ومفتاح تشغيل/إيقاف */
export function Switch({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={s.switchRow} onClick={() => onChange(!checked)}>
      <span className={s.switchText}>
        <b>{title}</b>
        {description && <small>{description}</small>}
      </span>
      <span className={s.switch} aria-hidden="true" />
    </button>
  );
}
