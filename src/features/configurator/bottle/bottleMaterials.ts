import { Color, MeshPhysicalMaterial, MeshStandardMaterial, type Texture } from "three";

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

/**
 * Molded polypropylene cap, satin. Recolored in place (setMaterialColor);
 * the palettes avoid pure black and pure white so the ribs stay readable.
 */
export function createCapMaterial(color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: 0.42,
    envMapIntensity: 0.9,
  });
}

/**
 * Frosted molded plastic (the reference's translucent white bottle).
 * Rough transmission blurs whatever is inside, so the tablets read as soft
 * shapes behind the wall, as in the photo. `color` tints both the surface
 * and the light passing through, so pale tints stay believable.
 */
export function createFrostedPlasticMaterial(color: string): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: 0.34,
    transmission: 0.9,
    ior: 1.49,
    thickness: 0.02,
    attenuationColor: new Color(color),
    attenuationDistance: 0.25,
    specularIntensity: 0.6,
    sheen: 0.25,
    sheenRoughness: 0.8,
    sheenColor: new Color("#ffffff"),
    envMapIntensity: 1,
  });
}

/**
 * Solid HDPE: the same body tint as the frosted version, but no transmission,
 * so nothing inside shows. A soft satin finish (medium roughness, light
 * sheen and a faint clearcoat) keeps the molded-plastic highlights of the
 * frosted bottle, so switching finish doesn't change the bottle's character.
 */
export function createOpaquePlasticMaterial(color: string): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: 0.42,
    specularIntensity: 0.6,
    sheen: 0.3,
    sheenRoughness: 0.8,
    sheenColor: new Color("#ffffff"),
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.9,
  });
}

/** How much darker the inside of a translucent bottle is than its outside. */
const INTERIOR_SHADE = 0.72;

/**
 * Dim, matte inside surface of a translucent bottle (see
 * createInteriorGeometry). Tinted like the body, but darker, so the gaps
 * between tablets read gray through the frosted wall, as in the photo.
 */
export function createInteriorMaterial(bodyColor: string): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(bodyColor).multiplyScalar(INTERIOR_SHADE),
    metalness: 0,
    roughness: 1,
    envMapIntensity: 0.5,
  });
}

export function setInteriorColor(material: MeshStandardMaterial, bodyColor: string) {
  material.color.set(bodyColor).multiplyScalar(INTERIOR_SHADE);
}

/** Updates a material's tint in place (frosted plastic also tints transmitted light). */
export function setMaterialColor(material: MeshStandardMaterial | MeshPhysicalMaterial, color: string) {
  material.color.set(color);
  if (material instanceof MeshPhysicalMaterial && material.transmission > 0) {
    material.attenuationColor.set(color);
  }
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
