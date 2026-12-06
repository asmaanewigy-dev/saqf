import { EXTRA_NAME, EXTRAS, type Extra, type Project } from "@saqf/engine";

/** سطر الشقة تحت العنوان (نوع المبنى والتشطيب والارتفاع) */
export const flatMeta = (p: Pick<Project, "status" | "height" | "kind">) =>
  [
    p.kind === "villa" ? "فيلا" : p.kind === "commercial" ? "محل أو مكتب" : null,
    p.status === "brick" ? "طوب أحمر" : "محارة جاهزة",
    `${p.kind === "villa" ? "ارتفاع الدور" : "ارتفاع"} ${p.height} م`,
  ]
    .filter(Boolean)
    .join(" · ");

/** الافتراضات والاستثناءات اللي المقايسة مبنية عليها (بتتغير حسب البنود الإضافية) */
export function estimateNotes(extras: readonly Extra[] = []): string[] {
  const left = EXTRAS.filter((x) => !extras.includes(x)).map((x) => EXTRA_NAME[x]);
  return [
    "كمية الشراء = الصافي + الهالك، مقرّبة لأقرب كرتونة كاملة.",
    "الأبواب 90×210 سم، شبابيك الغرف 150×120، شباك الحمام 60×60، وبتتخصم بالكامل.",
    ...(extras.includes("openings") ? ["الأبواب 90×210 سم بالحلق، والشبابيك ألوميتال بنفس مقاساتها."] : []),
    ...(extras.includes("ac") ? ["التكييف: جهاز 1.5 حصان لكل 20 م²، شامل التأسيس والتركيب."] : []),
    ...(extras.includes("kitchen") ? ["المطبخ: دواليب أرضي ومعلّق على نص محيط المطبخ، بالرخامة."] : []),
    `غير شامل: ${[...left, "الإشراف الهندسي", "الضرائب"].join("، ")}.`,
    "المقايسة تقديرية ولازم مراجعة مهندس قبل التعاقد.",
  ];
}
