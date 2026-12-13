"use client";

import type { TabletConfig } from "../config/tablet.schema";
import { TABLET_SPECS } from "../config/specs";

/**
 * One tablet resting on y = 0, driven only by its config so the tablet
 * configurator, bottle contents and carton samples can all reuse it.
 *
 * M0 placeholder primitives. M1 replaces them with TabletGeometry (domed
 * faces, real score grooves) and TabletMaterials.
 */
export function Tablet({ config }: { config: TabletConfig }) {
  const spec = TABLET_SPECS[config.shape];
  const material = <meshStandardMaterial color={config.color} roughness={TABLET_SPECS.roughness} />;

  if (config.shape === "round") {
    return (
      <mesh position={[0, spec.height / 2, 0]}>
        <cylinderGeometry args={[spec.width / 2, spec.width / 2, spec.height, 64]} />
        {material}
      </mesh>
    );
  }
  if (config.shape === "oblong") {
    const radius = spec.depth / 2;
    return (
      <mesh position={[0, spec.height / 2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[spec.height / spec.depth, 1, 1]}>
        <capsuleGeometry args={[radius, spec.width - spec.depth, 8, 32]} />
        {material}
      </mesh>
    );
  }
  return (
    <mesh position={[0, spec.height / 2, 0]}>
      <boxGeometry args={[spec.width, spec.height, spec.depth]} />
      {material}
    </mesh>
  );
}
