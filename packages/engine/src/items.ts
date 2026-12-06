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
  | "shower"
  | "stairTread"
  | "handrail"
  | "facadeFinish"
  | "roofInsulation"
  | "roofTile"
  | "suspendedCeiling"
  | "commercialLight"
  | "glassFacade"
  | "glassDoor"
  | "shutter"
  | "interiorDoor"
  | "aluWindow"
  | "acUnit"
  | "kitchenCabinet";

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

/** ارتفاع الدرجة بالمتر */
export const STAIR_RISE = 0.17;
/** سمك البلاطة بين الدورين بالمتر (السلم بيطلع الارتفاع + البلاطة) */
export const SLAB_THICKNESS = 0.2;
/** طول الدرابزين لكل درجة بالمتر (النايمة 30 سم على الميل) */
export const HANDRAIL_PER_STEP = 0.35;
/** ارتفاع سور السطح بالمتر */
export const PARAPET_HEIGHT = 1;
/** ارتفاع العزل على سور السطح بالمتر */
export const ROOF_WATERPROOF_UPSTAND = 0.3;

/** باب الواجهة الزجاج: 100 × 240 سم */
export const GLASS_DOOR = { width: 1, height: 2.4 } as const;
/** إنارة المحل: سبوت لكل 2 م² (عرض البضاعة محتاج إضاءة أعلى) */
export const SHOP_LIGHT_AREA = 2;
/** إنارة المكتب: بانل لكل 3 م² */
export const OFFICE_LIGHT_AREA = 3;

/** جهاز تكييف 1.5 حصان لكل 20 م² */
export const AC_AREA = 20;

/** الأحياز اللي ليها أبواب داخلية خشب (البلكونة بابها ألوميتال، والواجهة الزجاج ليها أبوابها) */
const WOOD_DOOR_TYPES: readonly Space["type"][] = ["reception", "bedroom", "bath", "kitchen", "corridor", "shop", "office"];
/** الأحياز اللي فيها شبابيك جوه المبنى (شبابيك الواجهة هي نفسها شبابيك الأوض، فمش بتتحسب مرتين) */
const WINDOW_TYPES: readonly Space["type"][] = [...WOOD_DOOR_TYPES, "stairs"];
/** الأحياز اللي بيتحط فيها تكييف */
const AC_TYPES: readonly Space["type"][] = ["reception", "bedroom", "shop", "office"];

/** عدد درجات السلم من دور للي فوقه */
export const stairSteps = (height: number) => Math.ceil((height + SLAB_THICKNESS) / STAIR_RISE - 1e-9);

type ProjectSettings = Pick<Project, "height" | "status" | "extras">;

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
    case "shop":
    case "office": {
      const shop = space.type === "shop";
      const per = shop ? SHOP_LIGHT_AREA : OFFICE_LIGHT_AREA;
      plaster();
      add("floorTile", g.A, "الطول × العرض");
      add("skirting", g.P - space.doors * OPENINGS.door.width, "المحيط − عرض الأبواب");
      add("wallPaint", g.wallsNet, "المحيط × الارتفاع − الفتحات");
      add("suspendedCeiling", g.A, "مساحة السقف");
      add("commercialLight", Math.ceil(g.A / per), `وحدة إنارة كل ${per} م²`);
      add(
        "elecPoint",
        shop ? Math.ceil(g.A / 5) + 2 : Math.ceil(g.A / 4) + 2,
        shop ? "برايز عرض + مفاتيح" : "برايز + داتا + مفاتيح",
      );
      break;
    }
    case "storefront": {
      // L = عرض الواجهة، W = ارتفاعها. الأبواب أبواب زجاج جوه الواجهة
      const front = space.L * space.W;
      const doorA = space.doors * GLASS_DOOR.width * GLASS_DOOR.height;
      add("glassFacade", Math.max(0, front - doorA), "عرض × ارتفاع الواجهة − الأبواب");
      add("glassDoor", space.doors, "طقم لكل باب");
      add("shutter", front, "عرض × ارتفاع الواجهة (باب الصاج بيقفل الفتحة كلها)");
      add("elecPoint", 2, "إنارة يافطة + بريزة");
      break;
    }
    case "stairs": {
      // L = عرض الدرجة، W = طول بيت السلم. سلم برجلين ورا بعض، فبيت السلم عرضه 2 × عرض الدرجة
      const steps = stairSteps(g.H);
      const width = 2 * space.L;
      const footprint = width * space.W;
      const walls = Math.max(0, 2 * (width + space.W) * g.H - g.winA);
      if (brick) add("plaster", walls + footprint, "حوائط بيت السلم + السقف");
      add("stairTread", steps * space.L, `${steps} درجة × عرض الدرجة (نايمة وقايمة)`);
      add("floorTile", width * space.L, "البسطة: 2 × عرض الدرجة × عرض الدرجة");
      add("handrail", steps * HANDRAIL_PER_STEP, `${steps} درجة × ${HANDRAIL_PER_STEP * 100} سم`);
      add("wallPaint", walls, "محيط بيت السلم × الارتفاع − الشبابيك");
      add("ceiling", footprint, "مساحة بيت السلم");
      add("elecPoint", 2, "إنارة + مفتاح");
      break;
    }
    case "facade": {
      // L = عرض الواجهة، W = ارتفاعها
      const face = Math.max(0, space.L * space.W - g.doorA - g.winA);
      if (brick) add("plaster", face, "عرض × ارتفاع الواجهة − الفتحات");
      add("facadeFinish", face, "عرض × ارتفاع الواجهة − الفتحات");
      add("elecPoint", Math.ceil(space.L / 4), "إنارة واجهة كل 4 م");
      break;
    }
    case "roof": {
      add("roofInsulation", g.A + g.P * ROOF_WATERPROOF_UPSTAND, "مساحة السطح + 30 سم على السور");
      add("roofTile", g.A, "الطول × العرض");
      add("facadeFinish", g.P * PARAPET_HEIGHT, "محيط السور × 1 م (الوش الداخلي)");
      add("elecPoint", 2, "إنارة + بريزة");
      break;
    }
  }
  // البنود الإضافية (تاسك #33): بس لو المستخدم اختارها
  const extras = project.extras ?? [];
  if (extras.includes("openings")) {
    if (WOOD_DOOR_TYPES.includes(space.type)) add("interiorDoor", space.doors, "عدد الأبواب");
    if (WINDOW_TYPES.includes(space.type)) add("aluWindow", g.winA, "عدد الشبابيك × مقاس الشباك");
    if (space.type === "balcony") add("aluWindow", g.doorA, "باب البلكونة ألوميتال");
  }
  if (extras.includes("ac") && AC_TYPES.includes(space.type))
    add("acUnit", Math.ceil(g.A / AC_AREA), `جهاز لكل ${AC_AREA} م²`);
  if (extras.includes("kitchen") && space.type === "kitchen")
    add("kitchenCabinet", g.P * KITCHEN_CABINET_SHARE, "نص محيط المطبخ دواليب (أرضي + معلّق)");
  return out;
}
