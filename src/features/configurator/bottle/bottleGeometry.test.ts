import { describe, expect, test } from "vitest";
import { expectSoundGeometry, maxRadius } from "@/test/geometryChecks";
import { LIQUID_BOTTLE, TABLET_BOTTLE, type BottleShape } from "../config/specs";
import {
  createBottleBodyGeometry,
  createBottleNeckGeometry,
  createCapBodyGeometry,
  createCapRidgesGeometry,
  createCavity,
  createInteriorGeometry,
  createLabelGeometry,
  createLiquidGeometry,
  labelSize,
} from "./bottleGeometry";

const BOTTLES: Record<string, BottleShape> = { "glass (liquid bottle)": LIQUID_BOTTLE, "plastic (tablet bottle)": TABLET_BOTTLE };
const close = (a: number, b: number, tolerance = 1e-3) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tolerance);

describe.each(Object.entries(BOTTLES))("%s", (_, S) => {
  const shoulderTop = S.shoulder[S.shoulder.length - 1][1];

  test("body: sound, as wide as the spec, from the floor to the shoulder", () => {
    const g = createBottleBodyGeometry(S);
    const { box } = expectSoundGeometry(g);
    close(maxRadius(g), S.body.radius);
    close(box.min.y, 0);
    close(box.max.y, shoulderTop);
  });

  test("neck: sound, reaches the lip at the neck top", () => {
    const g = createBottleNeckGeometry(S);
    const { box } = expectSoundGeometry(g);
    close(box.max.y, S.neck.top, 2e-3);
    close(maxRadius(g), S.neck.radius, 2e-3);
  });

  test("cap shell: sound, cap radius, from the skirt to the top", () => {
    const g = createCapBodyGeometry(S);
    const { box } = expectSoundGeometry(g);
    close(box.max.y, S.cap.top);
    close(box.min.y, S.cap.skirt.bottom);
    expect(maxRadius(g)).toBeLessThanOrEqual(S.cap.radius + 1e-6);
  });

  test("cap ridges: sound, the configured rib count and band", () => {
    const g = createCapRidgesGeometry(S);
    const { box } = expectSoundGeometry(g);
    close(box.min.y, S.cap.ribs.bottom);
    close(box.max.y, S.cap.ribs.top);
    // Ribs stand out from the cap by their depth.
    close(maxRadius(g), S.cap.radius, S.cap.ribs.depth + 1e-6);
    const samplesPerRib = 8;
    const ring = createCapRidgesGeometry(S, samplesPerRib, 1).getAttribute("position").count;
    // One ring of samples per row edge: count × samples (+ a closing seam column).
    expect(ring).toBeGreaterThanOrEqual(2 * S.cap.ribs.count * samplesPerRib);
  });

  test("cap sits on the neck: wider than the neck, overlapping its top", () => {
    expect(S.cap.radius).toBeGreaterThan(S.neck.radius);
    expect(S.cap.skirt.bottom).toBeLessThan(S.neck.top);
    expect(S.cap.top).toBeGreaterThan(S.neck.top);
  });

  test("label: sound, wraps the configured arc just outside the body", () => {
    const g = createLabelGeometry(S);
    const { box } = expectSoundGeometry(g);
    close(maxRadius(g), S.body.radius + S.label.offset);
    close(box.min.y, S.label.bottom);
    close(box.max.y, S.label.top);
    const { width, height } = labelSize(S);
    close(width, (S.label.arcDegrees * Math.PI) / 180 * (S.body.radius + S.label.offset));
    close(height, S.label.top - S.label.bottom);
    // The gap is at the back (−z): no label vertex is directly behind the bottle.
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const angle = Math.abs(Math.atan2(p.getX(i), p.getZ(i))); // 0 = front
      expect(angle).toBeLessThanOrEqual((S.label.arcDegrees / 2) * (Math.PI / 180) + 1e-6);
    }
  });

  test("interior and liquid: sound, inside the cavity", () => {
    const interior = createInteriorGeometry(S);
    expectSoundGeometry(interior);
    expect(maxRadius(interior)).toBeLessThan(S.body.radius - S.wall.side + 1e-6);
    const liquid = createLiquidGeometry(S, LIQUID_BOTTLE.liquid);
    const { box } = expectSoundGeometry(liquid);
    // Filled to the fill line (the meniscus rises by the wall gap where it meets the glass).
    expect(box.max.y).toBeLessThanOrEqual(LIQUID_BOTTLE.liquid.fill + LIQUID_BOTTLE.liquid.gap + 1e-6);
    expect(box.min.y).toBeGreaterThanOrEqual(S.wall.base - 1e-6);
    expect(maxRadius(liquid)).toBeLessThan(S.body.radius - S.wall.side);
  });

  test("cavity: floor, wall and shoulder radii", () => {
    const cavity = createCavity(S);
    expect(cavity.floorY).toBe(S.wall.base);
    expect(cavity.topY).toBeGreaterThan(S.body.straightTop);
    expect(cavity.topY).toBeLessThan(shoulderTop);
    close(cavity.radiusAt((S.body.straightTop + 0.2) / 2), S.body.radius - S.wall.side);
    expect(cavity.radiusAt(cavity.floorY - 0.01)).toBe(0);
    expect(cavity.radiusAt(cavity.topY + 0.01)).toBe(0);
    // Rounded inner heel: narrower just above the floor than up the wall.
    expect(cavity.radiusAt(cavity.floorY + 0.005)).toBeLessThan(cavity.radiusAt(0.3));
    // The shoulder narrows toward the neck.
    expect(cavity.radiusAt(cavity.topY - 0.005)).toBeLessThan(cavity.radiusAt(S.body.straightTop));
  });
});
