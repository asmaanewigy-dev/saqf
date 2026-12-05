"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";
import { activeTab, TABS } from "./tabs";
import s from "./tabbar.module.css";

/** شريط التنقل اللي تحت */
export function TabBar() {
  const active = activeTab(usePathname());
  return (
    <nav className={s.tabs} aria-label="التنقل الرئيسي">
      <div className={s.inner}>
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={s.tab} aria-current={t.href === active ? "page" : undefined}>
            <Icon name={t.icon} size={22} strokeWidth={t.href === active ? 2.2 : 1.8} />
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
