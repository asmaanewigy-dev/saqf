"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useFlat } from "@/state/FlatProvider";

/**
 * بيجهز الشقة قبل ما الشاشات تظهر:
 * ?demo=1 بيحمّل الشقة التجريبية (و ?demo=villa الفيلا، و ?demo=shop المحل) مرة واحدة ويشيل الـ ?demo=1 من العنوان،
 * ولو مفيش شقة محفوظة بيبدأ شقة جديدة فاضية.
 */
function Gate({ children }: { children: ReactNode }) {
  const { flat, ready, loadDemo, startNew } = useFlat();
  const demo = useSearchParams().get("demo");
  const wantsDemo = demo === "1" || demo === "villa" || demo === "shop";
  const handled = useRef(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!ready || handled.current) return;
    handled.current = true;
    if (wantsDemo) {
      loadDemo(demo === "villa" ? "villa" : demo === "shop" ? "commercial" : "flat");
      window.history.replaceState(null, "", window.location.pathname);
    } else if (!flat) {
      startNew();
    }
    setSettled(true);
  }, [ready, wantsDemo, demo, flat, loadDemo, startNew]);

  if (!settled || !flat) return <p style={{ padding: 18, color: "var(--muted)" }}>بنحمّل شقتك…</p>;
  return <>{children}</>;
}

export function FlatGate({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
