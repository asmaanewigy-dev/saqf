"use client";

import { useMemo } from "react";
import { supplierRequests, type Quotes } from "@saqf/engine";
import { activeQuotes } from "@/lib/quotes";
import { useCatalog } from "./CatalogProvider";
import { useFlat } from "./FlatProvider";

/** عروض الموردين اللي داخلة في الإجمالي دلوقتي (مؤكدة وصالحة والكميات زي ما هي) */
export function useActiveQuotes(): Quotes {
  const { flat, quotes } = useFlat();
  const { catalog } = useCatalog();
  return useMemo(() => {
    if (!flat || quotes.length === 0) return {};
    return activeQuotes(quotes, supplierRequests(flat.spaces, flat.project, catalog));
  }, [flat, quotes, catalog]);
}
