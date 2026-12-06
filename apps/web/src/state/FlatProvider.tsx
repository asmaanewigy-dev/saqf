"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  clearFlat,
  demoFlat,
  loadFlat,
  newFlat,
  saveFlat,
  type Flat,
} from "./flat";
import {
  api,
  fromServer,
  startAction,
  type Account,
  type SyncStatus,
} from "./sync";

interface FlatContextValue {
  /** null لحد ما نقرا الحفظ من الجهاز، أو لو مفيش شقة لسه */
  flat: Flat | null;
  /** اتقرا الحفظ من الجهاز ولا لسه */
  ready: boolean;
  update: (fn: (flat: Flat) => Flat) => void;
  loadDemo: () => void;
  startNew: () => void;
  /** الحساب: null لحد ما نسأل السيرفر */
  account: Account | null;
  /** حالة الحفظ على الحساب */
  sync: SyncStatus;
  /** خروج: بيمسح الشقة من الجهاز كمان (عشان لو الجهاز مشترك) */
  signOut: () => Promise<void>;
}

const FlatContext = createContext<FlatContextValue | null>(null);

const storage = () =>
  typeof window === "undefined" ? undefined : window.localStorage;

/** بعد آخر تعديل بقد إيه نبعت للسيرفر */
const PUSH_DELAY = 800;
/** لو الحفظ فشل، نحاول تاني بعد قد إيه */
const RETRY_DELAY = 10_000;

/** بيمسك بيانات الشقة ويحفظها على الجهاز مع كل تغيير، وعلى الحساب لو المستخدم داخل */
export function FlatProvider({ children }: { children: ReactNode }) {
  const [flat, setFlat] = useState<Flat | null>(null);
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [sync, setSync] = useState<SyncStatus>("local");

  const latest = useRef<Flat | null>(null);
  const signedIn = useRef(false);
  /** بيزيد مع كل تعديل من المستخدم، عشان نعرف لو عدّل وإحنا بنحفظ */
  const version = useRef(0);
  const pushing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const set = useCallback((next: Flat | null) => {
    latest.current = next;
    setFlat(next);
  }, []);

  // ---------- الحفظ على السيرفر ----------

  const push = useCallback(async (): Promise<void> => {
    const f = latest.current;
    if (!f?.dirty || !signedIn.current) return;
    if (pushing.current)
      return void (timer.current = setTimeout(() => void push(), PUSH_DELAY));
    pushing.current = true;
    const v = version.current;
    setSync("syncing");
    try {
      let res = f.serverId
        ? await api.replace(f.serverId, f)
        : await api.create(f);
      // الشقة اتمسحت من السيرفر (أو مش بتاعته): نحفظها كشقة جديدة
      if (res.status === 404 && f.serverId) res = await api.create(f);
      if (res.status === 401) {
        signedIn.current = false;
        setAccount((a) => a && { ...a, user: null });
        setSync("local");
      } else if (res.data && (res.status === 200 || res.status === 201)) {
        const cur = latest.current;
        if (cur)
          set({
            ...cur,
            serverId: res.data.id,
            dirty: version.current !== v ? true : undefined,
          });
        setSync(version.current !== v ? "syncing" : "saved");
      } else {
        setSync("error");
        timer.current = setTimeout(() => void push(), RETRY_DELAY);
      }
    } catch {
      // مفيش نت: التغييرات متحفظة على الجهاز، ونحاول تاني
      setSync("error");
      timer.current = setTimeout(() => void push(), RETRY_DELAY);
    } finally {
      pushing.current = false;
    }
    if (version.current !== v) await push();
  }, [set]);

  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    if (signedIn.current)
      timer.current = setTimeout(() => void push(), PUSH_DELAY);
  }, [push]);

  // ---------- التحميل أول مرة ----------

  useEffect(() => {
    set(loadFlat(storage()));
    setReady(true);

    let cancelled = false;
    (async () => {
      const me = await api.me().catch(() => null);
      if (cancelled) return;
      const acc = me?.data ?? { available: false, user: null };
      setAccount(acc);
      if (!acc.user) return;
      signedIn.current = true;
      setSync("syncing");
      const v = version.current;
      try {
        const list = latest.current?.serverId ? null : await api.list();
        let action = startAction(latest.current, list?.data?.projects[0]?.id);
        if (action.kind === "load") {
          const res = await api.get(action.id);
          if (cancelled) return;
          if (res.data && res.status === 200) {
            // لو عدّل وإحنا بنجيب، تعديله هو اللي يكسب
            if (version.current === v) {
              set(fromServer(res.data, latest.current));
              return setSync("saved");
            }
            action = { kind: "push" };
          } else if (res.status === 404 && latest.current) {
            // الشقة مش موجودة على الحساب ده: نعتبرها شقة جديدة
            set({ ...latest.current, serverId: undefined, dirty: true });
            action = { kind: "push" };
          } else return setSync("error");
        }
        if (action.kind === "push") return void (await push());
        setSync("saved");
      } catch {
        if (!cancelled) setSync("error");
      }
    })();

    const online = () => void push();
    window.addEventListener("online", online);
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
      window.removeEventListener("online", online);
    };
  }, [set, push]);

  useEffect(() => {
    if (ready && flat) saveFlat(storage(), flat);
  }, [flat, ready]);

  // ---------- التعديلات ----------

  const change = useCallback(
    (fn: (f: Flat | null) => Flat | null) => {
      const next = fn(latest.current);
      if (!next) return;
      version.current++;
      set({ ...next, dirty: true });
      schedule();
    },
    [set, schedule],
  );

  const update = useCallback(
    (fn: (f: Flat) => Flat) => change((f) => (f ? fn(f) : f)),
    [change],
  );
  // الشقة التجريبية بتحل محل الشقة الحالية (ونفس الشقة على الحساب لو متحفظة)
  const loadDemo = useCallback(
    () => change((f) => ({ ...demoFlat(), serverId: f?.serverId })),
    [change],
  );
  // شقة فاضية: مش تعديل من المستخدم، فمبتتحفظش على الحساب غير لما يعدّل فيها
  const startNew = useCallback(() => set(newFlat()), [set]);

  const signOut = useCallback(async () => {
    clearTimeout(timer.current);
    // آخر محاولة نحفظ قبل ما نخرج
    if (latest.current?.dirty && signedIn.current) await push();
    await api.logout().catch(() => undefined);
    signedIn.current = false;
    clearFlat(storage());
    set(null);
    setAccount((a) => a && { ...a, user: null });
    setSync("local");
  }, [push, set]);

  return (
    <FlatContext.Provider
      value={{
        flat,
        ready,
        update,
        loadDemo,
        startNew,
        account,
        sync,
        signOut,
      }}
    >
      {children}
    </FlatContext.Provider>
  );
}

export function useFlat() {
  const ctx = useContext(FlatContext);
  if (!ctx) throw new Error("useFlat لازم يتستخدم جوه FlatProvider");
  return ctx;
}
