import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui";
import { CatalogProvider } from "@/state/CatalogProvider";

export const metadata: Metadata = { title: "صفحة المهندس · سقف", robots: { index: false } };

export default function EngineerLayout({ children }: { children: React.ReactNode }) {
  return (
    <CatalogProvider>
      <ToastProvider>{children}</ToastProvider>
    </CatalogProvider>
  );
}
