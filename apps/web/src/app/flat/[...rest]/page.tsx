import Link from "next/link";

// مكان مؤقت لشاشات الشقة اللي لسه ما اتبنتش (الميزانية، المقايسة، الإعدادات، الحيز، إضافة حيز)
export default function ComingSoon() {
  return (
    <div style={{ padding: "40px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
      <h1 style={{ fontSize: 22 }}>الشاشة دي لسه بتتبني</h1>
      <p style={{ margin: 0, color: "var(--muted)" }}>هتكون جاهزة في تاسك جاية.</p>
      <Link href="/flat">رجوع للشقة</Link>
    </div>
  );
}
