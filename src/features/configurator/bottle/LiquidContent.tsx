"use client";

import type { BufferGeometry, Material } from "three";

/** Static liquid volume inside the glass, closed by a meniscus at the fill line. */
export function LiquidContent({ geometry, material }: { geometry: BufferGeometry; material: Material }) {
  return <mesh name="LiquidContent" geometry={geometry} material={material} dispose={null} />;
}
