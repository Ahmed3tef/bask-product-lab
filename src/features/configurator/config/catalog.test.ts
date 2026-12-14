import { describe, expect, test } from "vitest";
import {
  boardColor,
  CAP_COLORS,
  CARTON_BOARD_COLORS,
  FONT_FAMILIES,
  fontFamilyCss,
  GLASS_CAP_COLORS,
  LABEL_PAPER_COLORS,
  swatchName,
  TABLET_COLORS,
  TEXT_COLORS,
  TYPOGRAPHY_LABELS,
  viewFrame,
} from "./catalog";
import { hexColorSchema } from "./common.schema";
import { DEFAULT_CONFIG } from "./defaults";
import { bottleQuantityText, cartonCountText, cartonPackCount } from "./quantityText";
import { typographySchema } from "./text.schema";

describe("fonts", () => {
  test("the six packaging families, each defined once", () => {
    expect(Object.values(TYPOGRAPHY_LABELS)).toEqual(["Inter", "Manrope", "DM Sans", "Lora", "Playfair Display", "Space Grotesk"]);
    // Every schema value has a definition, and nothing more.
    expect(Object.keys(FONT_FAMILIES).sort()).toEqual([...typographySchema.options].sort());
    const variables = Object.values(FONT_FAMILIES).map((f) => f.cssVariable);
    expect(new Set(variables).size).toBe(variables.length);
  });

  test("CSS stacks fall back to the right generic family", () => {
    expect(fontFamilyCss("lora")).toBe("var(--font-lora), serif");
    expect(fontFamilyCss("inter")).toBe("var(--font-inter), sans-serif");
    for (const font of Object.values(FONT_FAMILIES)) expect(font.bold).toBeGreaterThanOrEqual(600);
  });

  test("defaults use a known family", () => {
    expect(FONT_FAMILIES[DEFAULT_CONFIG.bottle.text.typography]).toBeDefined();
    expect(FONT_FAMILIES[DEFAULT_CONFIG.carton.text.typography]).toBeDefined();
  });
});

describe("palettes", () => {
  const palettes = { GLASS_CAP_COLORS, CAP_COLORS, CARTON_BOARD_COLORS, LABEL_PAPER_COLORS, TABLET_COLORS, TEXT_COLORS };

  test.each(Object.entries(palettes))("%s: valid, distinct colors and names", (_, palette) => {
    for (const swatch of palette) expect(hexColorSchema.safeParse(swatch.value).success).toBe(true);
    expect(new Set(palette.map((s) => s.value.toLowerCase())).size).toBe(palette.length);
    expect(new Set(palette.map((s) => s.name)).size).toBe(palette.length);
  });

  test("defaults come from their palettes", () => {
    expect(swatchName(GLASS_CAP_COLORS, DEFAULT_CONFIG.bottle.glass.capColor)).toBe("Black");
    expect(swatchName(CARTON_BOARD_COLORS, DEFAULT_CONFIG.carton.boardColor)).toBe("White");
  });

  test("board colors define a believable inside and cut edge", () => {
    for (const board of CARTON_BOARD_COLORS) {
      expect(hexColorSchema.safeParse(board.inner).success).toBe(true);
      expect(hexColorSchema.safeParse(board.edge).success).toBe(true);
    }
    expect(boardColor("#b48c62").name).toBe("Kraft brown"); // case-insensitive
    // A color outside the palette (hand-edited link) still renders, with white board's inside.
    const custom = boardColor("#123456");
    expect(custom.value).toBe("#123456");
    expect(custom.inner).toBe(boardColor("#F4F4F1").inner);
    expect(swatchName(CAP_COLORS, "#123456")).toBe("#123456");
  });
});

describe("product dimensions", () => {
  test("the reference box frames at scale 1, centered on half its height", () => {
    const frame = viewFrame(DEFAULT_CONFIG, "carton");
    expect(frame.scale).toBeCloseTo(1);
    expect(frame.targetY).toBeCloseTo(0.5);
  });

  test("a bigger box frames further out; the bottle is fixed", () => {
    const big = structuredClone(DEFAULT_CONFIG);
    big.carton.dimensions = { width: 140, height: 180, depth: 90 };
    expect(viewFrame(big, "carton").scale).toBeGreaterThan(1.4);
    expect(viewFrame(big, "carton").targetY).toBeCloseTo(0.75);
    expect(viewFrame(big, "bottle").scale).toBe(1);
  });

  test("the tablet view scales with tablet length, never below 0.6", () => {
    const config = structuredClone(DEFAULT_CONFIG);
    config.tablet.dimensions.length = 22;
    expect(viewFrame(config, "tablet").scale).toBeCloseTo(2);
    config.tablet.dimensions.length = 5;
    expect(viewFrame(config, "tablet").scale).toBe(0.6);
  });
});

describe("printed quantities", () => {
  test("bottle: volume for liquids, count for tablets", () => {
    expect(bottleQuantityText({ material: "glass", contents: "liquid", quantity: 90 })).toBe("250 mL");
    expect(bottleQuantityText({ material: "plastic", contents: "liquid", quantity: 90 })).toBe("200 mL");
    expect(bottleQuantityText({ material: "plastic", contents: "tablets", quantity: 60 })).toBe("60 TABLETS");
  });

  test("box: packs from the quantity and blister size", () => {
    const blister = { rows: 2, columns: 5, foil: "silver" as const };
    expect(cartonPackCount(30, blister)).toBe(3);
    expect(cartonCountText(30, blister)).toEqual({ count: "30 Tablets", detail: "3 blister packs of 10 tablets" });
    expect(cartonCountText(7, blister).detail).toBe("1 blister pack of 7 tablets");
    expect(cartonCountText(25, blister).detail).toBe("3 blister packs");
  });
});
