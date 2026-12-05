/** لوجو سقف: مربع فيه خط السقف الأصفر وتلات أعمدة تحته */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <rect x="1" y="1" width="32" height="32" rx="8" fill="none" stroke="#fff" strokeWidth="2" />
      <line x1="7" y1="11" x2="27" y2="11" stroke="var(--yellow)" strokeWidth="3" strokeLinecap="round" />
      <rect x="9" y="17" width="4" height="10" fill="#fff" />
      <rect x="15" y="14" width="4" height="13" fill="#fff" />
      <rect x="21" y="19" width="4" height="8" fill="#fff" />
    </svg>
  );
}
