import type { AdminItem, AdminSupplier } from "@saqf/db";
import type { Unit } from "@saqf/engine";

export type AdminData = { suppliers: AdminSupplier[]; items: AdminItem[]; units: Unit[] };
export type PriceRow = { price: number; validFrom: string; validDays: number; source: "seed" | "admin" | "supplier" };

export const SOURCE_NAME: Record<PriceRow["source"], string> = { seed: "البيانات الأولى", admin: "الإدارة", supplier: "المورد" };

/** "+201012345678" ← "01012345678" (أسهل في القراية والكتابة) */
export const localLogin = (login: string | null) => (login ? login.replace(/^\+20/, "0") : "");

export type Res<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

/** طلب للوحة الإدارة: بيرجّع البيانات أو رسالة الخطأ بالعربي */
export async function call<T>(method: string, url: string, body?: unknown): Promise<Res<T>> {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return res.ok ? { ok: true, data } : { ok: false, status: res.status, error: data.error ?? "حصلت مشكلة. جرّب تاني." };
  } catch {
    return { ok: false, status: 0, error: "مفيش اتصال بالإنترنت." };
  }
}
