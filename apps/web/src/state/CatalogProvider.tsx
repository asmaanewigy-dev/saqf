"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEMO_CATALOG, DEMO_SUPPLIERS, type Catalog, type Supplier } from "@saqf/engine";

/*
 * الكتالوج والأسعار (تاسك #24).
 * بنجيبه من السيرفر (اللي المدير بيعدّله من لوحة الإدارة)، وبنحفظ آخر نسخة على الجهاز.
 * لو السيرفر مش متاح بنستخدم آخر نسخة محفوظة، ولو مفيش بنستخدم الأسعار التجريبية.
 */

export interface CatalogData {
  catalog: Catalog;
  suppliers: Record<string, Supplier>;
}

const DEMO: CatalogData = { catalog: DEMO_CATALOG, suppliers: DEMO_SUPPLIERS };
const KEY = "saqf.catalog.v1";

const CatalogContext = createContext<CatalogData>(DEMO);

/** شكل بسيط نتأكد بيه إن البيانات المحفوظة سليمة */
function valid(v: unknown): v is CatalogData {
  if (!v || typeof v !== "object") return false;
  const d = v as Partial<CatalogData>;
  return (
    !!d.catalog &&
    !!d.suppliers &&
    Object.keys(DEMO_CATALOG).every((k) => Array.isArray(d.catalog![k as keyof Catalog]?.options))
  );
}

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
