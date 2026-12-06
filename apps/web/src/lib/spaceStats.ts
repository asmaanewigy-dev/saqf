import {
  geometry,
  HANDRAIL_PER_STEP,
  stairSteps,
  type Space,
} from "@saqf/engine";
import { formatDecimal } from "./format";

/** أرقام سريعة تحت الخانات، حسب نوع الحيز */
export function spaceStats(space: Space, height: number): [string, string][] {
  const g = geometry(space, height);
  switch (space.type) {
    case "stairs":
      return [
        ["درجات", String(stairSteps(height))],
        ["بيت السلم", `${formatDecimal(2 * space.L * space.W)} m²`],
        [
          "درابزين",
          `${formatDecimal(stairSteps(height) * HANDRAIL_PER_STEP)} m`,
        ],
      ];
    case "facade":
      return [
        ["الواجهة", `${formatDecimal(space.L * space.W)} m²`],
        ["فتحات", `${formatDecimal(g.doorA + g.winA)} m²`],
        [
          "صافي",
          `${formatDecimal(Math.max(0, space.L * space.W - g.doorA - g.winA))} m²`,
        ],
      ];
    case "roof":
      return [
        ["السطح", `${formatDecimal(g.A)} m²`],
        ["محيط السور", `${formatDecimal(g.P)} m`],
      ];
    default:
      return [
        ["أرضية", `${formatDecimal(g.A)} m²`],
        ["محيط", `${formatDecimal(g.P)} m`],
        ["حوائط صافي", `${formatDecimal(g.wallsNet)} m²`],
      ];
  }
}
