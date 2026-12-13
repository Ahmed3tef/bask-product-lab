"use client";

import type { TabletConfig } from "../config/tablet.schema";
import { useTablet } from "./useTablet";

/** Tablet configurator space: 1 unit = 11 mm, so a typical tablet fills the stage. */
export const SHOWCASE_MM_PER_UNIT = 11;

/**
 * One full-detail tablet resting on y = 0, at its real size relative to an
 * 11 mm reference: a 20 mm caplet really does look bigger than a 6 mm pill.
 */
export function Tablet({ config }: { config: TabletConfig }) {
  const { geometry, material, dimensions } = useTablet(config, "high");
  return (
    <mesh
      name="Tablet"
      geometry={geometry}
      material={material}
      scale={dimensions.length / SHOWCASE_MM_PER_UNIT}
      dispose={null}
    />
  );
}
