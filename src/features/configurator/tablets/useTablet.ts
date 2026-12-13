"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { BufferGeometry, MeshPhysicalMaterial } from "three";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import type { TabletConfig } from "../config/tablet.schema";
import { getTabletGeometry, type TabletDetail } from "./TabletGeometry";
import { applyTabletAppearance, createTabletMaterial } from "./TabletMaterials";
import { normalizeDimensions, tabletProportions } from "./tabletModel";

export interface TabletResources {
  /** Shared, cached geometry in tablet space (length = 1). Use with `dispose={null}`. */
  geometry: BufferGeometry;
  /** This consumer's material; color and roughness update in place. */
  material: MeshPhysicalMaterial;
  /** Tablet length / width / thickness in millimetres (width = length for round). */
  dimensions: TabletConfig["dimensions"];
  /** Thickness in tablet space (length = 1): the geometry's height. */
  thicknessRatio: number;
}

/**
 * Everything a component needs to draw a configured tablet: the shared
 * geometry for its shape, proportions and score, plus a material owned by
 * the caller. One call per consumer (configurator, bottle, blister packs).
 */
export function useTablet(config: TabletConfig, detail: TabletDetail): TabletResources {
  const invalidate = useThree((s) => s.invalidate);
  const proportions = tabletProportions(config.shape, config.dimensions);
  const geometry = getTabletGeometry({ shape: config.shape, proportions, score: config.score, detail });

  const { material } = useDisposable(() => {
    const grain = createNoiseTexture(256, 5);
    grain.repeat.set(2, 2);
    return { grain, material: createTabletMaterial(config, grain) };
  });

  useEffect(() => {
    applyTabletAppearance(material, { color: config.color, roughness: config.roughness });
    invalidate();
  }, [material, config.color, config.roughness, invalidate]);

  return {
    geometry,
    material,
    dimensions: normalizeDimensions(config.shape, config.dimensions),
    thicknessRatio: proportions.thicknessRatio,
  };
}
