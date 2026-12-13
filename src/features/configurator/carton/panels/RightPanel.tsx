"use client";

import { useCallback } from "react";
import type { BufferGeometry } from "three";
import { drawRightSide } from "../cartonArtwork";
import { wallArtWidth } from "../cartonGeometry";
import { CartonPanel, PANEL_DENSITY, type SharedPanelProps } from "../CartonPanel";

/** Right side (+x): information block and placeholder code area, as on the reference. */
export function RightPanel({ shared, geometry }: { shared: SharedPanelProps; geometry: BufferGeometry }) {
  const { dims, copy, style } = shared;
  const artWidth = wallArtWidth(dims.D / 2, dims.r);
  const artHeight = dims.wallHeight;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, wPx: number, hPx: number) => drawRightSide(ctx, wPx, hPx, artWidth, artHeight, copy, style),
    [artWidth, artHeight, copy, style],
  );
  return (
    <CartonPanel
      name="RightPanel"
      geometry={geometry}
      rotation-y={Math.PI / 2}
      artWidth={artWidth}
      artHeight={artHeight}
      pxPerUnit={PANEL_DENSITY.detailed}
      draw={draw}
      {...shared}
    />
  );
}
