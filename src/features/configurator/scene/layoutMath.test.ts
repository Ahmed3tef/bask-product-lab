import { describe, expect, test } from "vitest";
import { LOGO_SIZE } from "../config/logo.schema";
import { logoRect } from "../logo/logoPlacement";
import { canLieFlat, ORIENTATION_ANGLE, orientationPose, productSilhouette } from "./orientation";

describe("logo placement", () => {
  const area = { x: 10, y: 20, width: 400, height: 300 };

  test.each([
    [800, 200],
    [200, 600],
    [300, 300],
  ])("a %i×%i logo keeps its aspect ratio and stays inside the area", (w, h) => {
    for (const size of [LOGO_SIZE.min, 0.4, LOGO_SIZE.max]) {
      for (const align of ["left", "center", "right"] as const) {
        for (const position of [0, 0.5, 1]) {
          const r = logoRect(area, { visible: true, size, align, position }, w, h);
          expect(r.width / r.height).toBeCloseTo(w / h, 9);
          expect(r.x).toBeGreaterThanOrEqual(area.x - 1e-9);
          expect(r.y).toBeGreaterThanOrEqual(area.y - 1e-9);
          expect(r.x + r.width).toBeLessThanOrEqual(area.x + area.width + 1e-9);
          expect(r.y + r.height).toBeLessThanOrEqual(area.y + area.height + 1e-9);
        }
      }
    }
  });

  test("alignment and position", () => {
    const placement = { visible: true, size: 0.5, align: "left" as const, position: 0 };
    const left = logoRect(area, placement, 400, 100);
    expect(left.x).toBe(area.x);
    expect(left.y).toBe(area.y);
    const right = logoRect(area, { ...placement, align: "right", position: 1 }, 400, 100);
    expect(right.x + right.width).toBeCloseTo(area.x + area.width);
    expect(right.y + right.height).toBeCloseTo(area.y + area.height);
    const center = logoRect(area, { ...placement, align: "center" }, 400, 100);
    expect(center.x + center.width / 2).toBeCloseTo(area.x + area.width / 2);
  });

  test("size is a share of the width (for wide logos)", () => {
    const r = logoRect(area, { visible: true, size: 0.5, align: "left", position: 0 }, 1000, 100);
    expect(r.width).toBeCloseTo(200);
  });
});

describe("lay flat", () => {
  const carton = { depth: 50, height: 120 };

  test("only the box lies flat", () => {
    expect(canLieFlat("carton")).toBe(true);
    expect(canLieFlat("bottle")).toBe(false);
    expect(canLieFlat("tablet")).toBe(false);
    expect(productSilhouette("bottle", carton)).toBeNull();
  });

  test("upright: no rotation or offset", () => {
    const pose = orientationPose(productSilhouette("carton", carton)!, 0);
    expect(pose.rotationX).toBeCloseTo(0);
    expect(pose.y).toBeCloseTo(0);
    expect(pose.z).toBeCloseTo(0);
    expect(pose.height).toBeCloseTo(1);
  });

  test("lying on its back: as tall as its depth, centered, on the floor", () => {
    const pose = orientationPose(productSilhouette("carton", carton)!, ORIENTATION_ANGLE.horizontal);
    expect(pose.rotationX).toBeCloseTo(-Math.PI / 2);
    expect(pose.height).toBeCloseTo(50 / 120);
    expect(pose.z).toBeCloseTo(0.5); // the box's height now runs along z, re-centered
  });

  test("never below the floor while turning", () => {
    const silhouette = productSilhouette("carton", { depth: 90, height: 60 })!;
    for (let i = 0; i <= 20; i++) {
      const angle = (i / 20) * (Math.PI / 2);
      const pose = orientationPose(silhouette, angle);
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const lowest = Math.min(...silhouette.map(([z, y]) => y * c + z * s)) + pose.y;
      expect(lowest).toBeCloseTo(0, 12);
    }
  });
});
