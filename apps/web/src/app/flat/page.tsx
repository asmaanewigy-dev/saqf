import Link from "next/link";

// مكان مؤقت لشاشة الشقة، هتتبني في تاسك #11
export default function FlatPage() {
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "40px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
      <h1 style={{ fontSize: 22 }}>شاشة الشقة</h1>
      <p style={{ margin: 0, color: "var(--muted)" }}>الشاشة دي لسه بتتبني.</p>
      <Link href="/">رجوع للبداية</Link>
    </main>
  );
}
