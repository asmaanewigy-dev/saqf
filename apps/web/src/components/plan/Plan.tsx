import type { Space } from "@saqf/engine";
import { formatDecimal } from "@/lib/format";
import s from "./plan.module.css";

type PlanSpace = Pick<Space, "name" | "L" | "W" | "doors" | "windows">;

/**
 * مسقط الحيز: الحوائط والشبابيك (أصفر) والأبواب (فتحة في الحيطة).
 * withDims بيضيف خطوط الأبعاد وقوس فتح الباب (للشاشات الكبيرة).
 */
export function Plan({ space, width, height, withDims = false }: { space: PlanSpace; width: number; height: number; withDims?: boolean }) {
  const { L, W, doors, windows } = space;
  const pad = withDims ? 34 : 8;
  const scale = Math.min((width - pad * 2) / L, (height - pad * 2) / W);
  const rw = L * scale;
  const rh = W * scale;
  const x = (width - rw) / 2 - (withDims ? 8 : 0);
  const y = (height - rh) / 2 + (withDims ? 8 : 0);
  const thick = withDims ? 7 : 3;

  const windowLines = Array.from({ length: windows }, (_, i) => {
    const len = Math.min(1.5 * scale, (rw / (windows + 1)) * 0.8);
    const cx = x + (rw * (i + 1)) / (windows + 1);
    return <line key={`w${i}`} className={s.win} x1={cx - len / 2} y1={y} x2={cx + len / 2} y2={y} strokeWidth={thick} />;
  });

  const doorShapes = Array.from({ length: doors }, (_, i) => {
    const r = Math.min(0.9 * scale, rw * 0.28);
    const dx = x + (withDims ? 12 : 4) + i * (r + 10);
    return (
      <g key={`d${i}`}>
        <line className={s.gap} x1={dx} y1={y + rh} x2={dx + r} y2={y + rh} strokeWidth={thick} />
        {withDims && <path className={s.arc} d={`M${dx + r} ${y + rh}V${y + rh - r}A${r} ${r} 0 0 0 ${dx} ${y + rh}`} />}
      </g>
    );
  });

  const ty = y - 16;
  const sx = x + rw + 18;

  return (
    <svg
      className={s.plan}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      {...(withDims ? { role: "img", "aria-label": `مسقط ${space.name} ${L} في ${W} متر` } : { "aria-hidden": true })}
    >
      <rect className={s.wall} x={x} y={y} width={rw} height={rh} strokeWidth={withDims ? 5 : 2} />
      {windowLines}
      {doorShapes}
      {withDims && (
        <g>
          <path className={s.dim} d={`M${x} ${ty}H${x + rw}M${x} ${ty - 6}V${ty + 6}M${x + rw} ${ty - 6}V${ty + 6}`} />
          <rect className={s.lab} x={x + rw / 2 - 22} y={ty - 9} width={44} height={17} />
          <text className={s.text} x={x + rw / 2} y={ty + 4} textAnchor="middle" fontSize={12}>
            {formatDecimal(L)}
          </text>
          <path className={s.dim} d={`M${sx} ${y}V${y + rh}M${sx - 6} ${y}H${sx + 6}M${sx - 6} ${y + rh}H${sx + 6}`} />
          <rect className={s.lab} x={sx - 18} y={y + rh / 2 - 9} width={36} height={17} />
          <text className={s.text} x={sx} y={y + rh / 2 + 4} textAnchor="middle" fontSize={12}>
            {formatDecimal(W)}
          </text>
        </g>
      )}
    </svg>
  );
}
