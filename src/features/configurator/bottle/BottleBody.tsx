"use client";

import type { BufferGeometry, Material } from "three";

/** Glass body from base to shoulder top: outer wall plus inner wall (real thickness). */
export function BottleBody({ geometry, material }: { geometry: BufferGeometry; material: Material }) {
  return <mesh name="BottleBody" geometry={geometry} material={material} dispose={null} />;
}
