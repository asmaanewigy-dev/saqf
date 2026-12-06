import { DEMO_CATALOG, DEMO_SUPPLIERS, type Catalog, type Supplier } from "@saqf/engine";

/** الكتالوج والموردين: من السيرفر، أو آخر نسخة محفوظة، أو الأسعار التجريبية */
export interface CatalogData {
  catalog: Catalog;
  suppliers: Record<string, Supplier>;
}

export const DEMO_CATALOG_DATA: CatalogData = { catalog: DEMO_CATALOG, suppliers: DEMO_SUPPLIERS };

/** مفتاح آخر نسخة من الكتالوج على الجهاز */
export const CATALOG_KEY = "saqf.catalog.v1";

/** شكل بسيط نتأكد بيه إن بيانات الكتالوج (من السيرفر أو المحفوظة) سليمة */
export function isCatalogData(v: unknown): v is CatalogData {
  if (!v || typeof v !== "object") return false;
  const d = v as Partial<CatalogData>;
  return (
    !!d.catalog &&
    !!d.suppliers &&
    Object.keys(DEMO_CATALOG).every((k) => Array.isArray(d.catalog![k as keyof Catalog]?.options))
  );
}
