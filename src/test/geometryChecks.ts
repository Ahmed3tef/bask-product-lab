import { expect } from "vitest";
import { Box3, Sphere, Vector3, type BufferGeometry } from "three";

/**
 * Structural checks every procedural geometry must pass: a position
 * attribute of finite numbers, finite unit normals (when present), indices
 * inside the vertex range, whole triangles, material groups that cover
 * the index range, and a valid bounding box and sphere. These say nothing
 * about how the geometry looks; see TESTING.md for the visual checks.
 */
export function expectSoundGeometry(geometry: BufferGeometry): { box: Box3; sphere: Sphere; size: Vector3 } {
  const position = geometry.getAttribute("position");
  expect(position, "position attribute").toBeDefined();
  expect(position.itemSize).toBe(3);
  expect(position.count).toBeGreaterThan(0);
  const values = position.array as ArrayLike<number>;
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) throw new Error(`position[${i}] is ${values[i]}`);
  }

  const index = geometry.getIndex();
  // Vertices no triangle uses (e.g. the bottom center of an open blister-cavity half) get no normal; skip them.
  const used = new Set<number>();
  if (index) for (let i = 0; i < index.count; i++) used.add(index.getX(i));
  const normal = geometry.getAttribute("normal");
  if (normal) {
    expect(normal.count).toBe(position.count);
    for (let i = 0; i < normal.count; i++) {
      if (index && !used.has(i)) continue;
      const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (!Number.isFinite(length) || Math.abs(length - 1) > 1e-3) throw new Error(`normal ${i} has length ${length}`);
    }
  }

  const count = index ? index.count : position.count;
  expect(count % 3, "whole triangles").toBe(0);
  if (index) {
    for (let i = 0; i < index.count; i++) {
      const v = index.getX(i);
      if (!(v >= 0 && v < position.count)) throw new Error(`index[${i}] = ${v} is out of range`);
    }
  }
  for (const group of geometry.groups) {
    expect(group.start).toBeGreaterThanOrEqual(0);
    expect(group.start + group.count).toBeLessThanOrEqual(count);
  }

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const box = geometry.boundingBox!;
  const sphere = geometry.boundingSphere!;
  expect(box.isEmpty()).toBe(false);
  for (const v of [box.min, box.max, sphere.center]) expect([v.x, v.y, v.z].every(Number.isFinite)).toBe(true);
  expect(sphere.radius).toBeGreaterThan(0);
  expect(Number.isFinite(sphere.radius)).toBe(true);
  return { box, sphere, size: box.getSize(new Vector3()) };
}

/** Largest distance of any vertex from the y axis. */
export function maxRadius(geometry: BufferGeometry): number {
  const p = geometry.getAttribute("position");
  let r = 0;
  for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i)));
  return r;
}
