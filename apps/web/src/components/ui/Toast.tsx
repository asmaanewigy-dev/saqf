"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import s from "./ui.module.css";

const ToastContext = createContext<(message: string) => void>(() => {});

/** رسالة قصيرة بتظهر تحت لثواني (زي "اتحفظت الأبعاد") */
export function ToastProvider({ children, duration = 2600 }: { children: ReactNode; duration?: number }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (m: string) => {
      if (timer.current) clearTimeout(timer.current);
      setMessage(m);
      timer.current = setTimeout(() => setMessage(null), duration);
    },
    [duration],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-live="polite">
        {message && <div className={s.toast}>{message}</div>}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
