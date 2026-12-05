import { geometry, OPENINGS } from "./geometry";
import type { Project, Space } from "./types";

/** مفاتيح البنود. كل مفتاح ليه منتجات وأسعار في الكتالوج (تاسك #6). */
export type ItemKey =
  | "plaster"
  | "floorTile"
  | "bathFloor"
  | "skirting"
  | "wallTile"
  | "wallPaint"
  | "ceiling"
  | "elecPoint"
  | "waterproof"
  | "plumbPoint"
  | "toilet"
  | "basin"
  | "shower";

/** بند في حيز: الكمية الصافية قبل الهالك، وطريقة حسابها */
export interface Item {
  key: ItemKey;
  /** الكمية الصافية بوحدة البند (م²، م ط، نقطة، عدد، طقم) */
  net: number;
  /** شرح طريقة الحساب للمستخدم */
  basis: string;
}

/** أقصى ارتفاع لتكسية حوائط الحمام بالمتر */
export const BATH_TILE_MAX_HEIGHT = 2.6;
/** ارتفاع العزل على حوائط الحمام بالمتر */
export const BATH_WATERPROOF_UPSTAND = 0.3;
/** نسبة محيط المطبخ اللي عليها دواليب */
export const KITCHEN_CABINET_SHARE = 0.5;
/** ارتفاع تكسية المطبخ فوق الرخامة بالمتر */
export const KITCHEN_BACKSPLASH_HEIGHT = 0.9;

type ProjectSettings = Pick<Project, "height" | "status">;

/**
 * يطلع بنود الحيز بكمياتها الصافية حسب نوعه.
 * المحارة بتتحسب بس لو الشقة طوب أحمر. البنود اللي كميتها صفر مش بتطلع.
 */
export function itemsFor(space: Space, project: ProjectSettings): Item[] {
  const g = geometry(space, project.height);
  const brick = project.status === "brick";
  const out: Item[] = [];
  const add = (key: ItemKey, net: number, basis: string) => {
    if (net > 0) out.push({ key, net, basis });
  };
  const plaster = () => {
    if (brick) add("plaster", g.wallsNet + g.A, "حوائط صافية بعد الفتحات + السقف");
  };

  switch (space.type) {
    case "reception":
    case "bedroom":
    case "corridor": {
      plaster();
      add("floorTile", g.A, "الطول × العرض");
      add("skirting", g.P - space.doors * OPENINGS.door.width, "المحيط − عرض الأبواب");
      add("wallPaint", g.wallsNet, "المحيط × الارتفاع − الفتحات");
      add("ceiling", g.A, "مساحة السقف");
      const points =
        space.type === "reception"
          ? Math.ceil(g.A / 4) + 4
          : space.type === "bedroom"
            ? Math.ceil(g.A / 4) + 3
            : 3;
      add("elecPoint", points, "إنارة + مفاتيح + برايز");
      break;
    }
    case "bath": {
      const tileH = Math.min(BATH_TILE_MAX_HEIGHT, g.H);
      plaster();
      add("waterproof", g.A + g.P * BATH_WATERPROOF_UPSTAND, "الأرضية + 30 سم على الحوائط");
      add("bathFloor", g.A, "الطول × العرض");
      add("wallTile", Math.max(0, g.P * tileH - g.doorA - g.winA), `المحيط × ${tileH} م − الفتحات`);
      add("ceiling", g.A, "مساحة السقف");
      add("elecPoint", 3, "إنارة + مفتاح + سخان");
      add("plumbPoint", 4, "قاعدة + حوض + دش + صفاية");
      add("toilet", 1, "طقم");
      add("basin", 1, "طقم");
      add("shower", 1, "طقم");
      break;
    }
    case "kitchen": {
      const backsplash = g.P * KITCHEN_CABINET_SHARE * KITCHEN_BACKSPLASH_HEIGHT;
      plaster();
      add("floorTile", g.A, "الطول × العرض");
      add("wallTile", backsplash, "نصف المحيط دواليب × 90 سم");
      add("wallPaint", Math.max(0, g.wallsNet - backsplash), "الحوائط الصافية − التكسية");
      add("ceiling", g.A, "مساحة السقف");
      add("elecPoint", Math.ceil(g.A / 2) + 3, "إنارة + برايز أجهزة");
      add("plumbPoint", 3, "حوض + غسالة أطباق + صرف");
      break;
    }
    case "balcony": {
      add("floorTile", g.A, "الطول × العرض");
      add("elecPoint", 2, "إنارة + بريزة");
      break;
    }
  }
  return out;
}
