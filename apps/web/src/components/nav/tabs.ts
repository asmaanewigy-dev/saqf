import type { IconName } from "@/components/ui/Icon";

export const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/flat", label: "الشقة", icon: "home" },
  { href: "/flat/budget", label: "الميزانية", icon: "budget" },
  { href: "/flat/estimate", label: "المقايسة", icon: "estimate" },
  { href: "/flat/settings", label: "الإعدادات", icon: "settings" },
];

/** التاب النشط: شاشات الحيز وإضافة حيز تابعة لتاب "الشقة" */
export function activeTab(pathname: string) {
  const match = TABS.slice(1).find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`));
  return match ? match.href : "/flat";
}
