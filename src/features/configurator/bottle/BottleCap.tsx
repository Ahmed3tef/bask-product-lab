"use client";

import type { BufferGeometry, Material } from "three";

type BottleCapProps = {
  bodyGeometry: BufferGeometry;
  ridgesGeometry: BufferGeometry;
  material: Material;
};

/** Cap shell: tamper band, groove, rounded top edge and top face. */
function CapBody({ geometry, material }: { geometry: BufferGeometry; material: Material }) {
  return <mesh name="CapBody" geometry={geometry} material={material} dispose={null} />;
}

/** Knurled grip band that fills the gap left in the cap shell. */
function CapRidges({ geometry, material }: { geometry: BufferGeometry; material: Material }) {
  return <mesh name="CapRidges" geometry={geometry} material={material} dispose={null} />;
}

/** Screw cap: two meshes, one shared material. Seated over the neck finish. */
export function BottleCap({ bodyGeometry, ridgesGeometry, material }: BottleCapProps) {
  return (
    <group name="BottleCap">
      <CapBody geometry={bodyGeometry} material={material} />
      <CapRidges geometry={ridgesGeometry} material={material} />
    </group>
  );
}
