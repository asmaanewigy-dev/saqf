import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { loadCatalog, sharedProject } from "@saqf/db";
import { DEMO_CATALOG, DEMO_SUPPLIERS, supplierRequests, todayIso } from "@saqf/engine";
import { Logo } from "@/components/brand/Logo";
import { EstimateNotes, EstimateSheet, flatMeta } from "@/components/estimate/EstimateSheet";
import { PdfButton } from "@/components/estimate/PdfButton";
import ui from "@/components/ui/ui.module.css";
import { formatFullDateAr } from "@/lib/format";
import { activeQuotes } from "@/lib/quotes";
import { getDb } from "@/server/db";
import s from "./shared.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

/** الشقة المتشاركة (مرة واحدة لكل طلب، للصفحة والعنوان) */
const load = cache(async (token: string) => {
  const db = getDb();
  return db ? sharedProject(db, token) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shared = await load((await params).token);
  return {
    title: shared ? `مقايسة ${shared.project.name} — سقف` : "سقف",
    // اللينك خاص: محدش يلاقيه في جوجل
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/** المقايسة زي ما المقاول أو المهندس يشوفها من لينك المشاركة (تاسك #30) */
export default async function SharedEstimate({ params }: Props) {
  const shared = await load((await params).token);
  if (!shared) notFound();

  const db = getDb()!;
  const { catalog, suppliers } = await loadCatalog(db).catch(() => ({ catalog: DEMO_CATALOG, suppliers: DEMO_SUPPLIERS }));
  // الميزانية مش بتتشارك، والمحرك مش محتاجها في حساب المقايسة
  const project = { ...shared.project, budget: 0, reserve: false };
  const { spaces } = shared;
  const quotes = activeQuotes(shared.quotes, supplierRequests(spaces, project, catalog));

  return (
    <main className={s.main}>
      <header className={s.brand}>
        <span className={s.logo}>
          <Logo size={28} />
        </span>
        <span>سقف</span>
        <small>مقايسة متشاركة للقراية بس</small>
      </header>

      <div>
        <h1 className={s.title}>مقايسة {shared.project.name}</h1>
        <p className={s.meta}>
          {flatMeta(shared.project)} · آخر تعديل {formatFullDateAr(shared.updatedAt)}
        </p>
      </div>

      {spaces.length === 0 ? (
        <p className={s.meta}>لسه مفيش أحياز في الشقة دي.</p>
      ) : (
        <EstimateSheet project={project} spaces={spaces} quotes={quotes} catalog={catalog} suppliers={suppliers} today={todayIso()} />
      )}
      <EstimateNotes extras={shared.project.extras} />

      <div className={s.actions}>
        <PdfButton name={shared.project.name} />
        <Link href="/" className={`${ui.btn} ${ui.outline}`}>
          اعمل مقايسة لشقتك
        </Link>
      </div>
    </main>
  );
}
