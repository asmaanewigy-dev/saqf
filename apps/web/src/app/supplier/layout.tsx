import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = { title: "صفحة المورد · سقف", robots: { index: false } };

export default function SupplierLayout({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
