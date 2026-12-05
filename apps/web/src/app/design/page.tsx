import type { Metadata } from "next";
import { DesignShowcase } from "./DesignShowcase";

export const metadata: Metadata = {
  title: "سقف — المكونات",
  robots: { index: false },
};

// صفحة للمطورين: بتعرض كل مكونات سقف في مكان واحد
export default function DesignPage() {
  return <DesignShowcase />;
}
