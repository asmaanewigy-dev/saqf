import { TabBar } from "@/components/nav/TabBar";
import { ToastProvider } from "@/components/ui";
import { FlatProvider } from "@/state/FlatProvider";
import { FlatGate } from "./FlatGate";
import s from "./flat.module.css";

/** كل شاشات الشقة: بيانات الشقة، والرسائل، وشريط التنقل */
export default function FlatLayout({ children }: { children: React.ReactNode }) {
  return (
    <FlatProvider>
      <ToastProvider>
        <div className={s.app}>
          <FlatGate>{children}</FlatGate>
        </div>
        <TabBar />
      </ToastProvider>
    </FlatProvider>
  );
}
