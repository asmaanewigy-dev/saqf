import { formatInt } from "@/lib/format";
import s from "./home.module.css";

export interface GaugePart {
  value: number;
  color: string;
}

/**
 * شريط بيقارن التكلفة بالسقف: كل جزء حيز، والخط الأصفر المتقطع هو السقف.
 * المقياس أكبر من الاتنين بـ 8٪ عشان يبقى فيه مسافة.
 */
export function Gauge({ total, cap, parts }: { total: number; cap: number; parts: GaugePart[] }) {
  const scale = Math.max(total, cap, 1) * 1.08;
  const pct = (v: number) => `${((Math.max(0, v) / scale) * 100).toFixed(2)}%`;
  return (
    <div className={s.gauge}>
      <div className={s.mark} style={{ insetInlineStart: 0, width: pct(cap) }}>
        <span>السقف {formatInt(cap)}</span>
      </div>
      <div className={s.track} role="img" aria-label={`التكلفة ${formatInt(total)} مقابل سقف ${formatInt(cap)}`}>
        {parts.map((p, i) => (
          <span key={i} style={{ width: pct(p.value), background: p.color }} />
        ))}
      </div>
    </div>
  );
}
