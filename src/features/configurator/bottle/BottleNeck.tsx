"use client";

import type { BufferGeometry, Material } from "three";

/** Neck finish: neck wall, rounded lip and the open bore. Shares the body's glass material. */
export function BottleNeck({ geometry, material }: { geometry: BufferGeometry; material: Material }) {
  return <mesh name="BottleNeck" geometry={geometry} material={material} dispose={null} />;
}
