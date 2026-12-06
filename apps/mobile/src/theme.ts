import { useColorScheme } from "react-native";

/** نفس ألوان الموقع (apps/web/src/app/globals.css) */
export const LIGHT = {
  ground: "#e9ebef",
  card: "#ffffff",
  text: "#0b1530",
  muted: "#555f74",
  line: "#d5d9e1",
  soft: "#f1f3f7",
  blue: "#2446f0",
  blueSoft: "#e8edff",
  yellow: "#ffc531",
  yellowInk: "#0b1530",
  yellowSoft: "#fff3cf",
  good: "#1e6b45",
  goodBg: "#ddf3e6",
  bad: "#a62e24",
  badBg: "#fbe3e0",
  hero: "#0b1530",
  heroText: "#ffffff",
  heroMuted: "#aeb8cf",
  heroLine: "rgba(255,255,255,0.26)",
  strong: "#0b1530",
  strongText: "#ffffff",
};

export type Colors = typeof LIGHT;

export const DARK: Colors = {
  ...LIGHT,
  ground: "#0a1122",
  card: "#141e36",
  text: "#e8ecf5",
  muted: "#a3aec6",
  line: "#26324f",
  soft: "#1b2742",
  blue: "#6a84ff",
  blueSoft: "#1d2a55",
  yellowSoft: "#3a2f0e",
  good: "#6bd19e",
  goodBg: "#12321f",
  bad: "#ff8a7a",
  badBg: "#3a1a17",
  hero: "#050b18",
  strong: "#e8ecf5",
  strongText: "#0b1530",
};

/** ألوان الوضع الحالي للجهاز (فاتح أو غامق) */
export const useColors = (): Colors => (useColorScheme() === "dark" ? DARK : LIGHT);

/** الخطوط: Alexandria للعناوين و IBM Plex Sans Arabic للنص (زي الموقع) */
export const FONT = {
  display: "Alexandria_700Bold",
  body: "IBMPlexSansArabic_400Regular",
  medium: "IBMPlexSansArabic_500Medium",
  bold: "IBMPlexSansArabic_700Bold",
} as const;

/** درجات الأزرق للأحياز من الأغلى للأرخص (زي الموقع) */
const RAMP = ["#2446F0", "#4563F4", "#6680F7", "#879CF9", "#A7B6FB", "#C3CEFC", "#DCE3FE", "#EEF1FF"];
export const rampColor = (i: number) => RAMP[Math.min(i, RAMP.length - 1)]!;
