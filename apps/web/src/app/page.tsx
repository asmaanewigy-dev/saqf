import { TIERS, TIER_NAME } from "@saqf/engine";
import styles from "./page.module.css";

// صفحة مؤقتة لحد ما نبني شاشة البداية الحقيقية (تاسك #10)
export default function Home() {
  return (
    <main className={styles.splash}>
      <div className={styles.ceil} aria-hidden="true">
        <i />
        <b />
        <i />
      </div>
      <h1 className={styles.title}>سقف</h1>
      <p className={styles.tagline}>شطّب شقتك تحت سقف ميزانيتك.</p>
      <p className={styles.muted}>المشروع لسه بيتبني. مستويات التشطيب اللي جاية من محرك الحساب:</p>
      <div className={styles.tiers}>
        {TIERS.map((t) => (
          <span key={t}>{TIER_NAME[t]}</span>
        ))}
      </div>
    </main>
  );
}
