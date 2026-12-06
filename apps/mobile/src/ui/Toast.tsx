import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/theme";
import { Txt } from "./Txt";

const ToastContext = createContext<(msg: string) => void>(() => undefined);

/** رسالة صغيرة تحت الشاشة بتختفي لوحدها (زي الموقع) */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const c = useColors();
  const insets = useSafeAreaInsets();

  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg && (
        <View pointerEvents="none" style={[styles.wrap, { bottom: insets.bottom + 80 }]}>
          <View style={[styles.toast, { backgroundColor: c.strong }]} accessibilityLiveRegion="polite" role="status">
            <Txt style={{ color: c.strongText }} weight="medium">
              {msg}
            </Txt>
          </View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  toast: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, maxWidth: 420 },
});
