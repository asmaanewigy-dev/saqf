"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CATALOG_KEY, DEMO_CATALOG_DATA, isCatalogData, type CatalogData } from "@saqf/shared/catalog";

/*
 * الكتالوج والأسعار (تاسك #24).
 * بنجيبه من السيرفر (اللي المدير بيعدّله من لوحة الإدارة)، وبنحفظ آخر نسخة على الجهاز.
 * لو السيرفر مش متاح بنستخدم آخر نسخة محفوظة، ولو مفيش بنستخدم الأسعار التجريبية.
 */

export type { CatalogData };

const DEMO = DEMO_CATALOG_DATA;
const KEY = CATALOG_KEY;
const valid = isCatalogData;

const CatalogContext = createContext<CatalogData>(DEMO);

function readCache(): CatalogData | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : null;
    return valid(v) ? v : null;
  } catch {
    return null;
  }
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CatalogData>(DEMO);

  useEffect(() => {
    const cached = readCache();
    if (cached) setData(cached);
    let cancelled = false;
    fetch("/api/catalog", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((v: unknown) => {
        if (cancelled || !valid(v)) return;
        setData(v);
        try {
          window.localStorage.setItem(KEY, JSON.stringify(v));
        } catch {
          // المساحة مليانة: مش مشكلة، هنجيبه تاني المرة الجاية
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return <CatalogContext.Provider value={data}>{children}</CatalogContext.Provider>;
}

/** الكتالوج والموردين الحاليين. ابعت catalog لكل دوال المحرك. */
export const useCatalog = () => useContext(CatalogContext);
