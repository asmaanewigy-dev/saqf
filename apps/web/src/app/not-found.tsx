import Link from "next/link";
import ui from "@/components/ui/ui.module.css";

/** صفحة "مش موجودة" بالعربي بدل صفحة Next الإنجليزي */
export default function NotFound() {
  return (
    <main
      style={{
        maxWidth: 480,
        margin: "0 auto",
        padding: "60px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <h1 style={{ fontSize: 26 }}>الصفحة دي مش موجودة</h1>
      <p style={{ margin: 0, color: "var(--muted)" }}>
        ممكن الرابط غلط، أو الحيز اتحذف.
      </p>
      <Link href="/flat" className={`${ui.btn} ${ui.blue}`}>
        رجوع للشقة
      </Link>
    </main>
  );
}
