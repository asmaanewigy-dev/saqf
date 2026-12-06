import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ProjectKind } from "@saqf/engine";
import { demoFlat, newFlat, type Flat } from "@saqf/shared/flat";
import { readFlat, writeFlat } from "@/lib/storage";

/**
 * الشقة اللي المستخدم شغال عليها، محفوظة على الموبايل (نفس شكل بيانات الموقع).
 * في النسخة دي مفيش حساب ولا مزامنة: كل حاجة على الجهاز.
 */
interface FlatState {
  /** لسه بنقرا من الجهاز */
  ready: boolean;
  flat: Flat | null;
  update: (fn: (f: Flat) => Flat) => void;
  /** يبدأ شقة جديدة فاضية، أو بيانات تجريبية لنوع معين */
  start: (from: "new" | ProjectKind) => void;
  /** يمسح الشقة ويرجع لشاشة البداية */
  clear: () => void;
}

const FlatContext = createContext<FlatState | null>(null);

export function FlatProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState<Flat | null>(null);

  useEffect(() => {
    let cancelled = false;
    void readFlat(AsyncStorage).then((f) => {
      if (cancelled) return;
      setFlat(f);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ready) void writeFlat(AsyncStorage, flat);
  }, [ready, flat]);

  const update = useCallback((fn: (f: Flat) => Flat) => setFlat((f) => (f ? fn(f) : f)), []);
  const start = useCallback((from: "new" | ProjectKind) => setFlat(from === "new" ? newFlat() : demoFlat(from)), []);
  const clear = useCallback(() => setFlat(null), []);

  const value = useMemo(() => ({ ready, flat, update, start, clear }), [ready, flat, update, start, clear]);
  return <FlatContext.Provider value={value}>{children}</FlatContext.Provider>;
}

export function useFlat() {
  const v = useContext(FlatContext);
  if (!v) throw new Error("useFlat لازم يبقى جوه FlatProvider");
  return v;
}
