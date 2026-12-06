import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CATALOG_KEY, DEMO_CATALOG_DATA, isCatalogData, type CatalogData } from "@saqf/shared/catalog";
import { apiUrl } from "@/lib/api";
import { readJson } from "@/lib/storage";

/**
 * الأسعار: من موقع سقف لو عنوانه متحدد، مع آخر نسخة محفوظة على الموبايل.
 * من غير نت أو من غير عنوان: الأسعار التجريبية (زي الموقع بالظبط).
 */
const CatalogContext = createContext<CatalogData>(DEMO_CATALOG_DATA);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CatalogData>(DEMO_CATALOG_DATA);

  useEffect(() => {
    let cancelled = false;
    const url = apiUrl("/api/catalog");
    void readJson(AsyncStorage, CATALOG_KEY, isCatalogData).then((cached) => {
      if (!cancelled && cached) setData(cached);
    });
    if (url) {
      fetch(url)
        .then((r) => (r.ok ? r.json() : null))
        .then((v: unknown) => {
          if (cancelled || !isCatalogData(v)) return;
          setData(v);
          void AsyncStorage.setItem(CATALOG_KEY, JSON.stringify(v)).catch(() => undefined);
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  return <CatalogContext.Provider value={data}>{children}</CatalogContext.Provider>;
}

/** الكتالوج والموردين الحاليين */
export const useCatalog = () => useContext(CatalogContext);
