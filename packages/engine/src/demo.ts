import type { Project, Space } from "./types";

/*
 * الشقة التجريبية: "شقة سموحة" من الـ prototype.
 * بتستخدم في زرار "جرّب بشقة تجريبية" وفي الاختبارات.
 * دوال بترجع نسخة جديدة كل مرة، عشان محدش يعدّل في الأصل بالغلط.
 */

export const demoProject = (): Project => ({
  name: "شقة سموحة",
  floor: "الدور الخامس",
  height: 3,
  status: "brick",
  level: "mid",
  budget: 250000,
  reserve: true,
});

export const demoSpaces = (): Space[] => [
  { id: "a1", type: "reception", name: "الريسبشن", L: 6.5, W: 4.5, doors: 1, windows: 2, sel: {}, keep: false },
  { id: "a2", type: "bedroom", name: "غرفة النوم الرئيسية", L: 4, W: 3.5, doors: 1, windows: 1, sel: {}, keep: false },
  { id: "a3", type: "bedroom", name: "غرفة الأطفال", L: 3.6, W: 3.2, doors: 1, windows: 1, sel: {}, keep: false },
  { id: "a4", type: "bath", name: "الحمام", L: 2.4, W: 1.8, doors: 1, windows: 1, sel: {}, keep: true },
  { id: "a5", type: "kitchen", name: "المطبخ", L: 3.2, W: 2.6, doors: 1, windows: 1, sel: {}, keep: true },
  { id: "a6", type: "corridor", name: "الطرقة", L: 4, W: 1.2, doors: 0, windows: 0, sel: {}, keep: false },
  { id: "a7", type: "balcony", name: "البلكونة", L: 3, W: 1.2, doors: 1, windows: 0, sel: {}, keep: false },
];
