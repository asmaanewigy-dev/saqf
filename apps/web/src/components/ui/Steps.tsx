import s from "./ui.module.css";

/** مؤشر الخطوات (مثلاً الخطوة 1 من 2) */
export function Steps({ current, total }: { current: number; total: number }) {
  return (
    <div className={s.steps} role="img" aria-label={`الخطوة ${current} من ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < current ? s.on : undefined} />
      ))}
    </div>
  );
}
