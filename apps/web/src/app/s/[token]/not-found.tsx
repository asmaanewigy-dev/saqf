import Link from "next/link";
import ui from "@/components/ui/ui.module.css";
import s from "./shared.module.css";

/** اللينك غلط أو صاحب الشقة وقّفه */
export default function SharedNotFound() {
  return (
    <main className={s.main}>
      <h1 className={s.title}>اللينك ده مش شغال</h1>
      <p className={s.meta}>ممكن يكون ناقص حرف، أو صاحب الشقة وقّف المشاركة. اطلب منه يبعتلك لينك جديد.</p>
      <Link href="/" className={`${ui.btn} ${ui.blue}`}>
        اعرف سقف
      </Link>
    </main>
  );
}
