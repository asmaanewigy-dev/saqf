"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { demoFlat, loadFlat, newFlat, saveFlat, type Flat } from "./flat";

interface FlatContextValue {
  /** null لحد ما نقرا الحفظ من الجهاز، أو لو مفيش شقة لسه */
  flat: Flat | null;
  /** اتقرا الحفظ من الجهاز ولا لسه */
  ready: boolean;
  update: (fn: (flat: Flat) => Flat) => void;
  loadDemo: () => void;
  startNew: () => void;
}

const FlatContext = createContext<FlatContextValue | null>(null);

const storage = () => (typeof window === "undefined" ? undefined : window.localStorage);

/** بيمسك بيانات الشقة ويحفظها على الجهاز مع كل تغيير */
export function FlatProvider({ children }: { children: ReactNode }) {
  const [flat, setFlat] = useState<Flat | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setFlat(loadFlat(storage()));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && flat) saveFlat(storage(), flat);
  }, [flat, ready]);

  const update = useCallback((fn: (f: Flat) => Flat) => setFlat((f) => (f ? fn(f) : f)), []);
  const loadDemo = useCallback(() => setFlat(demoFlat()), []);
  const startNew = useCallback(() => setFlat(newFlat()), []);

  return <FlatContext.Provider value={{ flat, ready, update, loadDemo, startNew }}>{children}</FlatContext.Provider>;
}

export function useFlat() {
  const ctx = useContext(FlatContext);
  if (!ctx) throw new Error("useFlat لازم يتستخدم جوه FlatProvider");
  return ctx;
}
