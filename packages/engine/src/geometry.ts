import type { Space } from "./types";

/** مقاسات الفتحات الافتراضية بالمتر (من افتراضات المقايسة في الـ prototype) */
export const OPENINGS = {
  /** باب 90 × 210 سم */
  door: { width: 0.9, height: 2.1 },
  /** شباك غرفة 150 × 120 سم */
  window: { width: 1.5, height: 1.2 },
  /** شباك حمام 60 × 60 سم */
  bathWindow: { width: 0.6, height: 0.6 },
} as const;

/** نتيجة حساب أبعاد حيز */
export interface Geometry {
  /** ارتفاع السقف بالمتر */
  H: number;
  /** مساحة الأرضية (= مساحة السقف) بالمتر المربع */
  A: number;
  /** المحيط بالمتر */
  P: number;
  /** مساحة الأبواب المخصومة بالمتر المربع */
  doorA: number;
  /** مساحة الشبابيك المخصومة بالمتر المربع */
  winA: number;
  /** مساحة الحوائط الصافية بعد خصم الفتحات بالمتر المربع (مش بتقل عن صفر) */
  wallsNet: number;
}

type SpaceDims = Pick<Space, "type" | "L" | "W" | "doors" | "windows">;

const area = (o: { width: number; height: number }) => o.width * o.height;

/**
 * يحسب أبعاد الحيز: المساحة والمحيط والحوائط الصافية.
 * الحوائط الصافية = المحيط × الارتفاع − مساحة الأبواب − مساحة الشبابيك.
 */
export function geometry(space: SpaceDims, height: number): Geometry {
  const A = space.L * space.W;
  const P = 2 * (space.L + space.W);
  const doorA = space.doors * area(OPENINGS.door);
  const windowArea = space.type === "bath" ? area(OPENINGS.bathWindow) : area(OPENINGS.window);
  const winA = space.windows * windowArea;
  const wallsNet = Math.max(0, P * height - doorA - winA);
  return { H: height, A, P, doorA, winA, wallsNet };
}
