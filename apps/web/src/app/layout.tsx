import type { Metadata, Viewport } from "next";
// الخطوط متضمنة في المشروع نفسه، فالبناء مش محتاج يوصل لـ Google Fonts
import "@fontsource/alexandria/500.css";
import "@fontsource/alexandria/600.css";
import "@fontsource/alexandria/700.css";
import "@fontsource/alexandria/800.css";
import "@fontsource/alexandria/900.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "سقف — شطّب شقتك تحت سقف ميزانيتك",
  description: "دخّل أبعاد شقتك، اختار خاماتك من موردين الإسكندرية، واعرف هتدفع كام بالظبط قبل ما تشتري حاجة.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
