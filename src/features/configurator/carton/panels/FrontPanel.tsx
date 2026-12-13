"use client";

import { useCallback } from "react";
import type { BufferGeometry, Material } from "three";
import { BrailleDots } from "../BrailleDots";
import { drawFront, frontBraille } from "../cartonArtwork";
import { wallArtWidth } from "../cartonGeometry";
import { CartonPanel, PANEL_DENSITY, type SharedPanelProps } from "../CartonPanel";

type Props = { shared: SharedPanelProps; geometry: BufferGeometry; brailleMaterial: Material };

/** Front: brand, embossed braille, product name, highlight, description, count and color bar. */
export function FrontPanel({ shared, geometry, brailleMaterial }: Props) {
  const { dims, copy, style } = shared;
  const artWidth = wallArtWidth(dims.W / 2, dims.r);
  const artHeight = dims.wallHeight;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, wPx: number, hPx: number) => drawFront(ctx, wPx, hPx, artWidth, artHeight, copy, style),
    [artWidth, artHeight, copy, style],
  );
  const braille = frontBraille(artWidth, artHeight, copy, style.align);

  return (
    <CartonPanel
      name="FrontPanel"
      geometry={geometry}
      artWidth={artWidth}
      artHeight={artHeight}
      pxPerUnit={PANEL_DENSITY.detailed}
      draw={draw}
      {...shared}
    >
      <BrailleDots block={braille} dims={dims} material={brailleMaterial} />
    </CartonPanel>
  );
}
