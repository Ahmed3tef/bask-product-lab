"use client";

import { useCallback } from "react";
import type { BufferGeometry } from "three";
import { drawBack } from "../cartonArtwork";
import { wallArtWidth } from "../cartonGeometry";
import { CartonPanel, PANEL_DENSITY, type SharedPanelProps } from "../CartonPanel";

/** Back: brand, description and disclaimer. Shares its wall geometry with the front. */
export function BackPanel({ shared, geometry }: { shared: SharedPanelProps; geometry: BufferGeometry }) {
  const { dims, copy, style } = shared;
  const artWidth = wallArtWidth(dims.W / 2, dims.r);
  const artHeight = dims.wallHeight;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, wPx: number, hPx: number) => drawBack(ctx, wPx, hPx, artWidth, artHeight, copy, style),
    [artWidth, artHeight, copy, style],
  );
  return (
    <CartonPanel
      name="BackPanel"
      geometry={geometry}
      rotation-y={Math.PI}
      artWidth={artWidth}
      artHeight={artHeight}
      pxPerUnit={PANEL_DENSITY.plain}
      draw={draw}
      {...shared}
    />
  );
}
