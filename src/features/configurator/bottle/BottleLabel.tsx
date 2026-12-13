"use client";

import { useCallback, useState } from "react";
import type { BufferGeometry } from "three";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useCanvasTexture } from "@/shared/three/useCanvasTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import type { BottleLabelCopy } from "../config/bottle.schema";
import { LIQUID_BOTTLE } from "../config/specs";
import { createLabelMaterial } from "./bottleMaterials";
import { labelSize } from "./bottleGeometry";
import { drawBottleLabel } from "./drawBottleLabel";

/** Label canvas width in pixels; height follows the label's physical aspect ratio. */
const CANVAS_WIDTH = 3072;

function readFontFamily(): string {
  const geist = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim();
  return geist ? `${geist}, system-ui, sans-serif` : "system-ui, sans-serif";
}

type BottleLabelProps = {
  geometry: BufferGeometry;
  copy: BottleLabelCopy;
  inkColor: string;
};

/**
 * Paper label: separate mesh with its own CanvasTexture. The texture is
 * repainted in place only when the copy or ink changes.
 */
export function BottleLabel({ geometry, copy, inkColor }: BottleLabelProps) {
  const { width, height } = labelSize();
  const [fontFamily] = useState(readFontFamily);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) =>
      drawBottleLabel(ctx, w, h, copy, {
        paper: LIQUID_BOTTLE.colors.label,
        ink: inkColor,
        rule: LIQUID_BOTTLE.colors.rule,
        fontFamily,
      }),
    [copy, inkColor, fontFamily],
  );
  const map = useCanvasTexture(CANVAS_WIDTH, Math.round((CANVAS_WIDTH * height) / width), draw);

  // The grain texture is returned too, so it is disposed along with the material.
  const { material } = useDisposable(() => {
    const grain = createNoiseTexture(256, 7);
    grain.repeat.set(24, 9); // fine paper tooth: many repeats across the label
    return { grain, material: createLabelMaterial(map, grain) };
  });

  return <mesh name="BottleLabel" geometry={geometry} material={material} dispose={null} />;
}
