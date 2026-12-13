import { Color, MeshPhysicalMaterial, type Texture } from "three";
import { TABLET_SPECS } from "../config/specs";

/**
 * Compressed-powder tablet: matte, with a faint chalky sheen and a fine
 * speckle bump so highlights break up like real pressed powder.
 * The caller owns the material and the grain texture (dispose both).
 */
export function createTabletMaterial(color: string, grain: Texture): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: TABLET_SPECS.roughness,
    sheen: 0.15,
    sheenRoughness: 0.85,
    sheenColor: new Color("#ffffff"),
    bumpMap: grain,
    bumpScale: 0.35,
    // Slightly below 1 so near-white tablets keep their bevel shading instead of clipping.
    envMapIntensity: 0.75,
  });
}
