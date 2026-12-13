"use client";

import { CARTON_SPECS } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";

/**
 * M0 placeholder: a box at the spec's proportions, with the accent bar as a
 * thin strip. M3 replaces this with CartonBody, CartonLabel and CartonFlaps.
 */
export function Carton() {
  const size = useConfiguratorStore((s) => s.carton.size);
  const finish = useConfiguratorStore((s) => s.carton.finish);
  const primaryColor = useConfiguratorStore((s) => s.carton.primaryColor);
  const { height, width, depth } = CARTON_SPECS.sizes[size];
  const bar = CARTON_SPECS.colorBarHeight * height;

  return (
    <group>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={CARTON_SPECS.board} roughness={CARTON_SPECS.roughness[finish]} />
      </mesh>
      <mesh position={[0, bar * 1.5, depth / 2 + 0.001]}>
        <planeGeometry args={[width * 0.86, bar]} />
        <meshStandardMaterial color={primaryColor} roughness={CARTON_SPECS.roughness[finish]} />
      </mesh>
    </group>
  );
}
