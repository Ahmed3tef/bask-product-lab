import { describe, expect, test } from "vitest";
import { expectSoundGeometry } from "@/test/geometryChecks";
import type { ScoreLine, TabletShape } from "../config/tablet.schema";
import { getTabletGeometry, type TabletDetail } from "./TabletGeometry";
import { normalizeDimensions, tabletFootprint, tabletProportions, typicalDimensions } from "./tabletModel";

const close = (a: number, b: number, tolerance = 2e-3) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tolerance);

const SHAPES: Array<[TabletShape, { widthRatio: number; thicknessRatio: number }]> = [
  ["round", { widthRatio: 1, thicknessRatio: 0.36 }],
  ["rounded-square", { widthRatio: 1, thicknessRatio: 0.42 }],
  ["rounded-square", { widthRatio: 0.6, thicknessRatio: 0.3 }],
  ["oblong", { widthRatio: 0.42, thicknessRatio: 0.21 }],
  ["oblong", { widthRatio: 0.25, thicknessRatio: 0.4 }],
];

describe("tablet geometry", () => {
  describe.each(SHAPES)("%s %o", (shape, proportions) => {
    test.each(["high", "medium", "low"] as TabletDetail[])("%s detail: sound, 1 long, its width and thickness", (detail) => {
      const g = getTabletGeometry({ shape, proportions, score: "none", detail });
      const { box, size } = expectSoundGeometry(g);
      // Tablet space: length = 1 along x, width along z, thickness along y from 0.
      // Coarser outlines (fewer samples) can fall just short of the exact extremes.
      const outline = { high: 0.002, medium: 0.005, low: 0.01 }[detail];
      close(size.x, 1, outline);
      close(size.z, shape === "round" ? 1 : proportions.widthRatio, outline);
      close(size.y, proportions.thicknessRatio);
      close(box.min.y, 0, 1e-6);
      close(box.min.x + box.max.x, 0);
    });

    test.each(["single", "cross"] as ScoreLine[])("%s score line: sound, groove below the crown", (score) => {
      const plain = getTabletGeometry({ shape, proportions, score: "none", detail: "high" });
      const scored = getTabletGeometry({ shape, proportions, score, detail: "high" });
      const { size } = expectSoundGeometry(scored);
      close(size.y, proportions.thicknessRatio);
      // Same mesh, with top-face vertices pressed down along the score line(s); the bottom is untouched.
      const a = plain.getAttribute("position");
      const b = scored.getAttribute("position");
      expect(b.count).toBe(a.count);
      let pressed = 0;
      let pressedAlongZ = 0;
      for (let i = 0; i < a.count; i++) {
        const dy = a.getY(i) - b.getY(i);
        expect(dy).toBeGreaterThanOrEqual(-1e-7);
        if (dy > 1e-6) {
          pressed++;
          expect(b.getY(i)).toBeGreaterThan(proportions.thicknessRatio / 2); // top half only
          if (Math.abs(b.getX(i)) > 0.05) pressedAlongZ++; // off the x = 0 line: only the cross's second groove
        }
      }
      expect(pressed).toBeGreaterThan(0);
      if (score === "single") expect(pressedAlongZ).toBe(0);
      else expect(pressedAlongZ).toBeGreaterThan(0);
    });

    test("blister cavity (top half): sound, sits on y = 0, half as tall", () => {
      const g = getTabletGeometry({ shape, proportions, score: "none", detail: "medium", part: "top" });
      const { box } = expectSoundGeometry(g);
      close(box.min.y, 0, 1e-6);
      expect(box.max.y).toBeLessThan(proportions.thicknessRatio);
    });
  });

  test("cache: same key, same geometry; proportions rounded to 0.01", () => {
    const a = getTabletGeometry({ shape: "oblong", proportions: { widthRatio: 0.421, thicknessRatio: 0.3 }, score: "none", detail: "low" });
    const b = getTabletGeometry({ shape: "oblong", proportions: { widthRatio: 0.419, thicknessRatio: 0.3 }, score: "none", detail: "low" });
    expect(b).toBe(a);
    const c = getTabletGeometry({ shape: "oblong", proportions: { widthRatio: 0.45, thicknessRatio: 0.3 }, score: "none", detail: "low" });
    expect(c).not.toBe(a);
  });
});

describe("tablet model", () => {
  test("round tablets: width follows length", () => {
    expect(normalizeDimensions("round", { length: 11, width: 7, thickness: 4 }).width).toBe(11);
    expect(normalizeDimensions("oblong", { length: 11, width: 14, thickness: 4 }).width).toBe(11);
  });

  test("proportions are relative to length", () => {
    expect(tabletProportions("oblong", { length: 20, width: 8, thickness: 5 })).toEqual({ widthRatio: 0.4, thicknessRatio: 0.25 });
  });

  test("typical dimensions per shape stay within sensible ranges", () => {
    for (const shape of ["round", "rounded-square", "oblong"] as const) {
      const d = typicalDimensions(shape, 12);
      expect(d.length).toBe(12);
      expect(d.width).toBeLessThanOrEqual(12);
      expect(d.thickness).toBeGreaterThanOrEqual(2);
    }
  });

  test("footprints scale with units", () => {
    const f = tabletFootprint("oblong", { length: 20, width: 8, thickness: 4 }, 0.01);
    expect(f.radius).toBeCloseTo(0.04);
    expect(f.core).toEqual([
      [expect.closeTo(-0.06), 0],
      [expect.closeTo(0.06), 0],
    ]);
  });
});
