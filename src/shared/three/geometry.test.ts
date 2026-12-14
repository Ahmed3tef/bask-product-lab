import { describe, expect, test } from "vitest";
import { Path, Vector2 } from "three";
import { expectSoundGeometry, maxRadius } from "@/test/geometryChecks";
import { radiusAt, revolve, sampleProfile } from "./geometry";

describe("sampleProfile", () => {
  test("drops repeated points (they would give NaN lathe normals)", () => {
    const path = new Path();
    path.moveTo(1, 0);
    path.lineTo(1, 0); // zero-length segment
    path.lineTo(1, 1);
    path.lineTo(0, 1);
    const points = sampleProfile(path, 4);
    for (let i = 1; i < points.length; i++) expect(points[i].distanceTo(points[i - 1])).toBeGreaterThan(0);
    expect(points[0]).toEqual(new Vector2(1, 0));
    expect(points[points.length - 1]).toEqual(new Vector2(0, 1));
  });
});

describe("revolve", () => {
  const cylinder = [new Vector2(0.5, 0), new Vector2(0.5, 1)];
  const cone = [new Vector2(0.3, 1), new Vector2(0, 1.5)];

  test("one profile: a sound lathe of that radius and height", () => {
    const g = revolve([cylinder], 32);
    const { box } = expectSoundGeometry(g);
    expect(maxRadius(g)).toBeCloseTo(0.5);
    expect(box.min.y).toBeCloseTo(0);
    expect(box.max.y).toBeCloseTo(1);
  });

  test("several profiles merge into one geometry", () => {
    const single = revolve([cylinder], 16).getAttribute("position").count;
    const merged = revolve([cylinder, cone], 16);
    const { box } = expectSoundGeometry(merged);
    expect(merged.getAttribute("position").count).toBeGreaterThan(single);
    expect(box.max.y).toBeCloseTo(1.5);
  });
});

describe("radiusAt", () => {
  const ascending = [new Vector2(1, 0), new Vector2(1, 1), new Vector2(0.5, 2)];

  test("interpolates linearly, in either direction", () => {
    expect(radiusAt(ascending, 0.5)).toBe(1);
    expect(radiusAt(ascending, 1.5)).toBeCloseTo(0.75);
    expect(radiusAt([...ascending].reverse(), 1.5)).toBeCloseTo(0.75);
  });

  test("throws outside the profile instead of extrapolating", () => {
    expect(() => radiusAt(ascending, 2.5)).toThrow();
    expect(() => radiusAt(ascending, -0.1)).toThrow();
  });
});
