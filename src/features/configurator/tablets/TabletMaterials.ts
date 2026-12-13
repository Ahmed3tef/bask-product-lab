import { Color, MeshPhysicalMaterial, type Texture } from "three";

/** What a tablet's surface looks like: its color and how rough the coating is. */
export interface TabletAppearance {
  color: string;
  /** 0.3 ≈ glossy film coating, 0.95 ≈ chalky uncoated powder. */
  roughness: number;
}

/**
 * Compressed-powder tablet with an optional coating. Rougher tablets get
 * more chalky sheen and stronger powder speckle; smoother ones read as
 * film-coated. The caller owns the material and the grain texture.
 */
export function createTabletMaterial(appearance: TabletAppearance, grain: Texture): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    metalness: 0,
    sheenRoughness: 0.85,
    sheenColor: new Color("#ffffff"),
    bumpMap: grain,
    // Slightly below 1 so near-white tablets keep their bevel shading instead of clipping.
    envMapIntensity: 0.75,
  });
  applyTabletAppearance(material, appearance);
  return material;
}

/** Updates color and roughness in place (no new material, no shader recompile). */
export function applyTabletAppearance(material: MeshPhysicalMaterial, { color, roughness }: TabletAppearance) {
  material.color.set(color);
  material.roughness = roughness;
  const chalk = (roughness - 0.3) / 0.65; // 0 = coated, 1 = chalky
  material.sheen = 0.04 + 0.14 * chalk;
  material.bumpScale = 0.1 + 0.3 * chalk;
}
