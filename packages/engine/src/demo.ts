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
  kind: "flat",
});

export const demoSpaces = (): Space[] => [
  { id: "a1", type: "reception", name: "الريسبشن", L: 6.5, W: 4.5, doors: 1, windows: 2, sel: {}, keep: false, storey: 0 },
  { id: "a2", type: "bedroom", name: "غرفة النوم الرئيسية", L: 4, W: 3.5, doors: 1, windows: 1, sel: {}, keep: false, storey: 0 },
  { id: "a3", type: "bedroom", name: "غرفة الأطفال", L: 3.6, W: 3.2, doors: 1, windows: 1, sel: {}, keep: false, storey: 0 },
  { id: "a4", type: "bath", name: "الحمام", L: 2.4, W: 1.8, doors: 1, windows: 1, sel: {}, keep: true, storey: 0 },
  { id: "a5", type: "kitchen", name: "المطبخ", L: 3.2, W: 2.6, doors: 1, windows: 1, sel: {}, keep: true, storey: 0 },
  { id: "a6", type: "corridor", name: "الطرقة", L: 4, W: 1.2, doors: 0, windows: 0, sel: {}, keep: false, storey: 0 },
  { id: "a7", type: "balcony", name: "البلكونة", L: 3, W: 1.2, doors: 1, windows: 0, sel: {}, keep: false, storey: 0 },
];

/*
 * فيلا تجريبية (تاسك #31): أرضي وأول، سلم بينهم، واجهتين وسطح.
 * الـ ids بحروف عشان متتلخبطش مع ids الشقة.
 */
export const demoVilla = (): { project: Project; spaces: Space[] } => {
  const sp = (id: string, storey: number, type: Space["type"], name: string, L: number, W: number, doors: number, windows: number, keep = false): Space => ({
    id,
    type,
    name,
    L,
    W,
    doors,
    windows,
    sel: {},
    keep,
    storey,
  });
  return {
    project: {
      name: "فيلا العجمي",
      floor: "",
      height: 3.2,
      status: "brick",
      level: "mid",
      budget: 1200000,
      reserve: true,
      kind: "villa",
    },
    spaces: [
      sp("v1", 0, "reception", "الريسبشن", 7, 5, 2, 3),
      sp("v2", 0, "kitchen", "المطبخ", 4, 3, 1, 1, true),
      sp("v3", 0, "bath", "حمام الضيوف", 2, 1.5, 1, 1),
      sp("v4", 0, "stairs", "السلم", 1.2, 5, 0, 1),
      sp("v5", 1, "bedroom", "غرفة النوم الرئيسية", 5, 4, 1, 2),
      sp("v6", 1, "bedroom", "غرفة الأولاد", 4, 3.6, 1, 1),
      sp("v7", 1, "bath", "الحمام", 2.6, 2, 1, 1, true),
      sp("v8", 1, "corridor", "الصالة", 5, 2, 0, 0),
      sp("v9", 0, "facade", "الواجهة الأمامية", 12, 7, 1, 6),
      sp("v10", 0, "facade", "الواجهة الخلفية", 12, 7, 1, 4),
      sp("v11", 0, "roof", "السطح", 12, 10, 1, 0),
    ],
  };
};
