"use client";

import type { ProjectKind } from "@saqf/engine";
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
  type QuoteItem,
  type SyncStatus,
} from "./sync";
import { replyKey, unseenReplies } from "@/lib/quotes";

interface FlatContextValue {
  /** null لحد ما نقرا الحفظ من الجهاز، أو لو مفيش شقة لسه */
  flat: Flat | null;
  /** اتقرا الحفظ من الجهاز ولا لسه */
  ready: boolean;
  update: (fn: (flat: Flat) => Flat) => void;
  loadDemo: (kind?: ProjectKind) => void;
  startNew: () => void;
  /** الحساب: null لحد ما نسأل السيرفر */
  account: Account | null;
  /** حالة الحفظ على الحساب */
  sync: SyncStatus;
  /** خروج: بيمسح الشقة من الجهاز كمان (عشان لو الجهاز مشترك) */
  signOut: () => Promise<void>;
  /** يفتح شقة تانية من الحساب. بيرجّع false لو مقدرش */
  openProject: (id: string) => Promise<boolean>;
  /** يبدأ شقة جديدة فاضية على الحساب */
  createProject: () => Promise<void>;
  /**
   * قبل ما نعمل حاجة على السيرفر: يحفظ أي تعديل لسه ما اتبعتش.
   * بيرجّع id الشقة على السيرفر لو كل التعديلات اتحفظت، أو null لو لسه.
   */
  flush: () => Promise<string | null>;
  /** عروض الموردين للشقة دي (من الحساب) */
  quotes: QuoteItem[];
  /** ردود جديدة المستخدم لسه ما شافهاش */
  newQuotes: QuoteItem[];
  /** يجيب العروض من السيرفر دلوقتي (أو يحطها لو معاه اللستة) */
  refreshQuotes: (list?: QuoteItem[]) => Promise<void>;
  /** المستخدم شاف كل الردود اللي موجودة */
  markQuotesSeen: () => void;
}

const FlatContext = createContext<FlatContextValue | null>(null);

const storage = () =>
  typeof window === "undefined" ? undefined : window.localStorage;

/** بعد آخر تعديل بقد إيه نبعت للسيرفر */
const PUSH_DELAY = 800;
/** كل قد إيه نسأل السيرفر على عروض جديدة */
const QUOTES_EVERY = 60_000;
const SEEN_KEY = "saqf.quotes.seen.v1";
const readSeen = (): Set<string> => {
  try {
    const v: unknown = JSON.parse(storage()?.getItem(SEEN_KEY) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
};
/** لو الحفظ فشل، نحاول تاني بعد قد إيه */
const RETRY_DELAY = 10_000;

/** بيمسك بيانات الشقة ويحفظها على الجهاز مع كل تغيير، وعلى الحساب لو المستخدم داخل */
export function FlatProvider({ children }: { children: ReactNode }) {
  const [flat, setFlat] = useState<Flat | null>(null);
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [sync, setSync] = useState<SyncStatus>("local");
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());

  const latest = useRef<Flat | null>(null);
  const signedIn = useRef(false);
  /** بيزيد مع كل تعديل من المستخدم، عشان نعرف لو عدّل وإحنا بنحفظ */
  const version = useRef(0);
  /** بيزيد لما نفتح شقة تانية، عشان رد حفظ الشقة القديمة ميتكتبش على الجديدة */
  const epoch = useRef(0);
  /** الحفظ اللي شغال دلوقتي (حفظ واحد بس في نفس الوقت) */
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const set = useCallback((next: Flat | null) => {
    latest.current = next;
    setFlat(next);
  }, []);

  // ---------- الحفظ على السيرفر ----------

  const push = useCallback(async (): Promise<void> => {
    while (inflight.current) await inflight.current;
    const f = latest.current;
    if (!f?.dirty || !signedIn.current) return;
    const v = version.current;
    const e = epoch.current;
    let retry = false;

    const run = (async () => {
      setSync("syncing");
      try {
        let res = f.serverId
          ? await api.replace(f.serverId, f)
          : await api.create(f);
        // الشقة اتمسحت من السيرفر (أو مش بتاعته): نحفظها كشقة جديدة
        if (res.status === 404 && f.serverId) res = await api.create(f);
        if (epoch.current !== e) return; // فتح شقة تانية وإحنا بنحفظ
        if (res.status === 401) {
          signedIn.current = false;
          setAccount((a) => a && { ...a, user: null });
          setSync("local");
        } else if (res.data && (res.status === 200 || res.status === 201)) {
          const cur = latest.current;
          const changed = version.current !== v;
          if (cur)
            set({
              ...cur,
              serverId: res.data.id,
              dirty: changed ? true : undefined,
            });
          setSync(changed ? "syncing" : "saved");
        } else {
          setSync("error");
          retry = true;
        }
      } catch {
        // مفيش نت: التغييرات متحفظة على الجهاز، ونحاول تاني
        if (epoch.current === e) {
          setSync("error");
          retry = true;
        }
      }
    })();
    inflight.current = run;
    try {
      await run;
    } finally {
      inflight.current = null;
    }
    if (retry) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void push(), RETRY_DELAY);
    } else if (epoch.current === e && version.current !== v) await push();
  }, [set]);

  /** يستنى أي حفظ شغال، ويحفظ أي تعديل لسه ما اتبعتش */
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (inflight.current) await inflight.current;
    if (latest.current?.dirty && signedIn.current) await push();
    const f = latest.current;
    return f && !f.dirty && f.serverId ? f.serverId : null;
  }, [push]);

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
    (kind?: ProjectKind) => change((f) => ({ ...demoFlat(kind), serverId: f?.serverId })),
    [change],
  );
  // شقة فاضية: مش تعديل من المستخدم، فمبتتحفظش على الحساب غير لما يعدّل فيها
  const startNew = useCallback(() => set(newFlat()), [set]);

  // ---------- عروض الموردين ----------

  const serverId = flat?.serverId;
  const userId = account?.user?.id;
  const quotesFor = useRef<string | undefined>(undefined);

  const refreshQuotes = useCallback(
    async (list?: QuoteItem[]) => {
      const id = latest.current?.serverId;
      if (!id || !signedIn.current) return setQuotes([]);
      if (list) {
        quotesFor.current = id;
        return setQuotes(list);
      }
      const res = await api.quotes(id).catch(() => null);
      // لو فتح شقة تانية وإحنا بنجيب، منكتبش عروض القديمة
      if (latest.current?.serverId !== id) return;
      if (res?.status === 200 && res.data) {
        quotesFor.current = id;
        setQuotes(res.data.quotes);
      }
    },
    [],
  );

  useEffect(() => setSeen(readSeen()), []);

  useEffect(() => {
    if (quotesFor.current !== serverId) setQuotes([]);
    if (!userId || !serverId) return;
    void refreshQuotes();
    const tick = () => {
      if (document.visibilityState === "visible") void refreshQuotes();
    };
    const timer = setInterval(tick, QUOTES_EVERY);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [userId, serverId, refreshQuotes]);

  const markQuotesSeen = useCallback(() => {
    setSeen((prev) => {
      const keys = quotes.map(replyKey).filter((k): k is string => !!k);
      if (keys.every((k) => prev.has(k))) return prev;
      // آخر 200 بس، عشان الحفظ ميكبرش على الفاضي
      const next = new Set([...prev, ...keys].slice(-200));
      try {
        storage()?.setItem(SEEN_KEY, JSON.stringify([...next]));
      } catch {
        // مش مهم
      }
      return next;
    });
  }, [quotes]);

  const newQuotes = unseenReplies(quotes, seen);

  const signOut = useCallback(async () => {
    // آخر محاولة نحفظ قبل ما نخرج
    await flush().catch(() => undefined);
    await api.logout().catch(() => undefined);
    signedIn.current = false;
    epoch.current++;
    clearFlat(storage());
    setQuotes([]);
    set(null);
    setAccount((a) => a && { ...a, user: null });
    setSync("local");
  }, [flush, set]);

  const openProject = useCallback(
    async (id: string) => {
      await flush();
      const res = await api.get(id).catch(() => null);
      if (!res?.data || res.status !== 200) return false;
      epoch.current++;
      version.current++;
      // العروض متربطة بالشقة اللي على الجهاز، فمش بتتنقل لشقة تانية
      set(fromServer(res.data, null));
      setSync("saved");
      return true;
    },
    [flush, set],
  );

  const createProject = useCallback(async () => {
    await flush();
    epoch.current++;
    version.current++;
    set({ ...newFlat(), dirty: true });
    await push();
  }, [flush, push, set]);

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
        openProject,
        createProject,
        flush,
        quotes,
        newQuotes,
        refreshQuotes,
        markQuotesSeen,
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
