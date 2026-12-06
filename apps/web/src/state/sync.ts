import type { Project, QuoteLine, Space } from "@saqf/engine";
import type { Flat } from "./flat";

/*
 * مزامنة الشقة مع الحساب (تاسك #22).
 *
 * القاعدة ببساطة:
 * - كل تغيير بيتحفظ على الجهاز فورًا، وبيتعلّم "dirty" لحد ما يتحفظ على السيرفر.
 * - لو داخل بحساب، بنبعت الشقة كلها للسيرفر بعد ما يبطّل يعدّل بلحظة.
 * - لو النت قاطع، التغييرات بتفضل على الجهاز وبنحاول تاني.
 * - لو جهازين عدّلوا في نفس الوقت، آخر واحد حفظ هو اللي بيكسب.
 */

export type SyncStatus = "local" | "syncing" | "saved" | "error";

/** مراجعة المهندس زي ما صاحب الشقة بيشوفها (تاسك #34) */
export interface OwnerReview {
  status: "requested" | "in_review" | "done";
  message: string | null;
  requestedAt: string;
  verdict: "ok" | "changes" | null;
  summary: string | null;
  notes: Record<string, string>;
  doneAt: string | null;
  stale: boolean;
}

export interface Account {
  /** السيرفر متوصل بقاعدة بيانات */
  available: boolean;
  user: { id: string; label: string; admin?: boolean; supplier?: boolean; engineer?: boolean } | null;
}

export interface ServerProject {
  id: string;
  updatedAt: string;
  project: Project;
  spaces: Space[];
}

/** شقة في لستة "شققي" */
export interface ProjectListItem {
  id: string;
  name: string;
  updatedAt: string;
  spaceCount: number;
  total: number;
  /** المتاح من الميزانية بعد الاحتياطي */
  cap: number;
}

/** اللي بيتبعت للسيرفر: الإعدادات والأحياز بس */
export const payload = (f: Flat) => ({ project: f.project, spaces: f.spaces });

/** الشقة من السيرفر، ومعاها العروض اللي على الجهاز (لسه مش على السيرفر) */
export const fromServer = (p: ServerProject, local: Flat | null): Flat => ({
  project: p.project,
  spaces: p.spaces,
  quotes: local?.quotes ?? {},
  serverId: p.id,
});

export type StartAction =
  | { kind: "push" }
  | { kind: "load"; id: string }
  | { kind: "none" };

/**
 * أول ما المستخدم يفتح الموقع وهو داخل بحساب: نعمل إيه بالشقة اللي على الجهاز؟
 * @param local الشقة اللي على الجهاز
 * @param latestServerId أحدث شقة على حسابه (لو فيه)
 */
export function startAction(
  local: Flat | null,
  latestServerId: string | undefined,
): StartAction {
  // الشقة دي متحفظة على الحساب قبل كده
  if (local?.serverId)
    return local.dirty
      ? { kind: "push" }
      : { kind: "load", id: local.serverId };
  // اشتغل على شقة قبل ما يدخل: منضيعهاش، نحفظها على حسابه كشقة جديدة
  if (local?.dirty && local.spaces.length > 0) return { kind: "push" };
  // جهاز جديد: نجيب آخر شقة من حسابه
  if (latestServerId) return { kind: "load", id: latestServerId };
  return local?.dirty ? { kind: "push" } : { kind: "none" };
}

type ApiResult<T> = { status: number; data: T | null };

async function call<T>(
  method: string,
  url: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  const res = await fetch(url, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data =
    res.status === 204
      ? null
      : ((await res.json().catch(() => null)) as T | null);
  return { status: res.status, data };
}

/** عرض سعر زي ما صاحب الشقة بيشوفه */
export interface QuoteItem {
  id: string;
  supplier: { code: string; name: string; area: string };
  status: "wait" | "ok";
  items: number;
  est: number;
  sentAt: string;
  lines: QuoteLine[];
  /** رد المورد بعرض مؤكد */
  reply: { offer: number; validDays: number; note: string | null; repliedAt: string } | null;
}

export const api = {
  me: () => call<Account>("GET", "/api/auth/me"),
  logout: () => call<{ ok: true }>("POST", "/api/auth/logout"),
  list: () => call<{ projects: ProjectListItem[] }>("GET", "/api/projects"),
  duplicate: (id: string) =>
    call<ServerProject>("POST", `/api/projects/${id}/duplicate`),
  remove: (id: string) => call<null>("DELETE", `/api/projects/${id}`),
  get: (id: string) => call<ServerProject>("GET", `/api/projects/${id}`),
  create: (f: Flat) => call<ServerProject>("POST", "/api/projects", payload(f)),
  quotes: (id: string) => call<{ quotes: QuoteItem[]; error?: string }>("GET", `/api/projects/${id}/quotes`),
  requestQuotes: (id: string, suppliers: string[]) =>
    call<{ quotes: QuoteItem[]; error?: string }>("POST", `/api/projects/${id}/quotes`, { suppliers }),
  share: (id: string) => call<{ token: string | null }>("GET", `/api/projects/${id}/share`),
  startShare: (id: string) => call<{ token: string }>("POST", `/api/projects/${id}/share`),
  stopShare: (id: string) => call<{ token: null }>("DELETE", `/api/projects/${id}/share`),
  review: (id: string) => call<{ review: OwnerReview | null; error?: string }>("GET", `/api/projects/${id}/review`),
  requestReview: (id: string, message: string) =>
    call<{ review: OwnerReview; error?: string }>("POST", `/api/projects/${id}/review`, { message }),
  cancelReview: (id: string) => call<{ review: null; error?: string }>("DELETE", `/api/projects/${id}/review`),
  replace: (id: string, f: Flat) =>
    call<ServerProject>("PUT", `/api/projects/${id}`, payload(f)),
};
