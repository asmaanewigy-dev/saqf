"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui";
import { replyKey } from "@/lib/quotes";
import { useFlat } from "@/state/FlatProvider";

/**
 * إشعار جوه الموقع لما يوصل عرض جديد من مورد (تاسك #29).
 * بيظهر مرة واحدة لكل رد، والنقطة على تبويب المقايسة بتفضل لحد ما يفتحها.
 */
export function QuoteNotifier() {
  const { newQuotes } = useFlat();
  const toast = useToast();
  const path = usePathname();
  const told = useRef(new Set<string>());

  useEffect(() => {
    if (path === "/flat/estimate") return; // هيشوفه في الصفحة نفسها
    const fresh = newQuotes.filter((q) => !told.current.has(replyKey(q)!));
    if (!fresh.length) return;
    for (const q of fresh) told.current.add(replyKey(q)!);
    toast(fresh.length === 1 ? `وصل عرض جديد من ${fresh[0]!.supplier.name}` : `وصلك ${fresh.length} عروض جديدة من الموردين`);
  }, [newQuotes, path, toast]);

  return null;
}
