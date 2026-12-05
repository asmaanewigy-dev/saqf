import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/*
 * بيحمّل محرك الحساب الأصلي من ملف الـ prototype عشان نقارن بيه.
 * الـ prototype هو المرجع: لو الحسابات اتغيرت عن قصد، لازم نحدّث الاختبار ونكتب السبب.
 */

const PROTOTYPE_PATH = fileURLToPath(new URL("../../../docs/prototype/saqf-prototype.html", import.meta.url));
const html = readFileSync(PROTOTYPE_PATH, "utf8");

const between = (start: string, end: string) => {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error(`مش لاقي "${start}" في الـ prototype`);
  return html.slice(a, b);
};

const constants = between("const TIERS=", "const TYPES=");
const engine = between("function geometry", "/* ---------- drawing");
const seed = between("const SEED=", "const KEY=");

/* eslint-disable @typescript-eslint/no-explicit-any */
export type PrototypeState = { project: any; spaces: any[]; quotes: Record<string, any> };

/** حالة الشقة التجريبية كما هي في الـ prototype */
export const prototypeSeed = (): PrototypeState => new Function(`${seed}return SEED();`)();

/** دوال الـ prototype مربوطة بحالة معينة */
export function prototypeEngine(S: PrototypeState) {
  return new Function("S", `${constants}${engine}return {geometry,itemsFor,priceItem,totals,usable,spaceTotal,savings};`)(S) as {
    geometry: (sp: any) => any;
    itemsFor: (sp: any) => any[];
    priceItem: (sp: any, it: any, tier?: string) => any;
    totals: () => any;
    usable: () => number;
    spaceTotal: (sp: any) => number;
    savings: () => any[];
  };
}
