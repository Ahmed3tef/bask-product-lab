import { Color, MeshPhysicalMaterial, MeshStandardMaterial, type Texture } from "three";
import type { CartonFinish } from "../config/carton.schema";

/*
 * Folding boxboard. The printed face is coated board; the finish is the
 * print varnish on top of it: matte (no varnish), satin, or gloss (a hard
 * clearcoat). No metalness anywhere: gloss is clearcoat and roughness.
 */

const FINISH: Record<CartonFinish, { roughness: number; clearcoat: number; clearcoatRoughness: number; sheen: number }> = {
  matte: { roughness: 0.8, clearcoat: 0, clearcoatRoughness: 0.5, sheen: 0.15 },
  satin: { roughness: 0.58, clearcoat: 0.3, clearcoatRoughness: 0.4, sheen: 0.08 },
  gloss: { roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07, sheen: 0 },
};

/** Printed face of a panel. `map` is that panel's artwork; `grain` adds board tooth. */
export function createPrintedBoardMaterial(map: Texture, grain: Texture, finish: CartonFinish): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    map,
    metalness: 0,
    bumpMap: grain,
    bumpScale: 0.25,
    sheenColor: new Color("#ffffff"),
    sheenRoughness: 0.8,
    envMapIntensity: 0.85,
  });
  applyFinish(material, finish);
  return material;
}

/** Updates the varnish in place (three recompiles only when clearcoat turns on or off). */
export function applyFinish(material: MeshPhysicalMaterial, finish: CartonFinish) {
  const f = FINISH[finish];
  material.roughness = f.roughness;
  material.clearcoat = f.clearcoat;
  material.clearcoatRoughness = f.clearcoatRoughness;
  material.sheen = f.sheen;
}

export function setMap(material: MeshPhysicalMaterial, map: Texture) {
  material.map = map;
}

/** Unprinted board face (braille dots): same varnish and board color as the print, no artwork. */
export function createPlainBoardMaterial(grain: Texture, finish: CartonFinish, color: string): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 0,
    bumpMap: grain,
    bumpScale: 0.25,
    sheenColor: new Color("#ffffff"),
    sheenRoughness: 0.8,
    envMapIntensity: 0.85,
  });
  applyFinish(material, finish);
  return material;
}

/** Uncoated inside of the board: matte, a shade duller than the face. */
export function createInnerBoardMaterial(grain: Texture, color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: 0.92,
    bumpMap: grain,
    bumpScale: 0.4,
    envMapIntensity: 0.6,
  });
}

/** Cut edge of the board core, seen at the lid and flaps. */
export function createBoardEdgeMaterial(color: string): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(color),
    metalness: 0,
    roughness: 0.95,
    envMapIntensity: 0.5,
  });
}

/** Recolors a board material in place (no shader recompile). */
export function setBoardColor(material: MeshStandardMaterial | MeshPhysicalMaterial, color: string) {
  material.color.set(color);
}
