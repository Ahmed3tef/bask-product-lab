"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import { TABLET_SPECS } from "../config/specs";
import type { TabletConfig } from "../config/tablet.schema";
import { setMaterialColor } from "../bottle/bottleMaterials";
import { getTabletGeometry } from "./TabletGeometry";
import { createTabletMaterial } from "./TabletMaterials";

/**
 * One full-detail tablet resting on y = 0, using the same cached geometry
 * generator as the bottle contents. Size is shown relative to the default
 * 11 mm tablet, so a 16 mm tablet really does look bigger than a 6 mm one.
 */
export function Tablet({ config }: { config: TabletConfig }) {
  const invalidate = useThree((s) => s.invalidate);
  const geometry = getTabletGeometry(config.shape, config.score, "high");

  const { material } = useDisposable(() => {
    const grain = createNoiseTexture(256, 5);
    grain.repeat.set(2, 2);
    return { grain, material: createTabletMaterial(config.color, grain) };
  });

  useEffect(() => {
    setMaterialColor(material, config.color);
    invalidate();
  }, [material, config.color, invalidate]);

  return (
    <mesh
      name="Tablet"
      geometry={geometry}
      material={material}
      scale={config.size / TABLET_SPECS.defaultSizeMm}
      dispose={null}
    />
  );
}
