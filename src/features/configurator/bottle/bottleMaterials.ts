import { Color, MeshPhysicalMaterial, MeshStandardMaterial, type Texture } from "three";
import { LIQUID_BOTTLE } from "../config/specs";

/*
 * PBR notes
 * - Nothing here uses metalness: gloss comes from low roughness and clearcoat.
 * - Only the glass is transmissive. three refracts a buffer of the *opaque*
 *   scene, so the liquid is deliberately opaque: that way it shows through
 *   the glass (tinted by it) and costs no extra transmission work.
 * - Units are the bottle's normalized space (height 1), so `thickness` and
 *   `attenuationDistance` are fractions of the bottle height.
 * - Colors were tuned against pixels sampled from the reference photo:
 *   empty shoulder ≈ #4D1D04–#5B2808, filled body ≈ near-black brown.
 */

/**
 * Amber soda-lime glass: clear and glossy, tinted by absorption.
 * Transmitted light ≈ attenuationColor ^ (thickness / attenuationDistance),
 * here squared, which lands the empty shoulder on the reference's deep amber.
 */
export function createAmberGlassMaterial(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: new Color("#ffffff"),
    metalness: 0,
    roughness: 0.035,
    transmission: 1,
    ior: 1.52,
    thickness: 0.1,
    attenuationColor: new Color("#c28a52"),
    attenuationDistance: 0.05,
    specularIntensity: 1,
    clearcoat: 0.5,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.2,
  });
}

/**
 * Liquid: an opaque, glossy, very dark amber-brown volume. Seen through the
 * amber glass it reads as the deep brown of a filled bottle, while the empty
 * shoulder above the fill line stays lighter: that contrast is the fill line.
 */
export function createLiquidMaterial(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: new Color("#4a1d06"),
    metalness: 0,
    roughness: 0.12,
    ior: 1.34,
    specularIntensity: 0.6,
    envMapIntensity: 0.6,
  });
}

/** Molded polypropylene cap: satin black. Off-black keeps the ribs readable. */
export function createCapMaterial(color: string = LIQUID_BOTTLE.colors.cap): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: 0.42,
    envMapIntensity: 0.9,
  });
}

/** Uncoated label paper: matte, with fine tooth from a tiled noise bump map. */
export function createLabelMaterial(map: Texture, grain: Texture): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map,
    metalness: 0,
    roughness: 0.86,
    bumpMap: grain,
    bumpScale: 0.6,
    envMapIntensity: 0.7,
  });
}
