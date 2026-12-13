"use client";

import { useThree, type ThreeElements } from "@react-three/fiber";
import { useEffect, type ReactNode } from "react";
import type { BufferGeometry, Material, Texture } from "three";
import { useCanvasTexture } from "@/shared/three/useCanvasTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import type { CartonFinish } from "../config/carton.schema";
import type { ArtStyle, CartonArtCopy } from "./cartonArtwork";
import type { CartonDims } from "./cartonGeometry";
import { applyFinish, createPrintedBoardMaterial, setMap } from "./cartonMaterials";

/** Canvas size is quantized so small dimension changes reuse the same texture. */
const QUANTUM = 32;
const MAX_PX = 3072;

export function canvasSize(width: number, height: number, pxPerUnit: number) {
  const scale = Math.min(1, MAX_PX / (Math.max(width, height) * pxPerUnit));
  const q = (units: number) => Math.max(QUANTUM, Math.round((units * pxPerUnit * scale) / QUANTUM) * QUANTUM);
  return { widthPx: q(width), heightPx: q(height) };
}

export type PanelDraw = (ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number) => void;

/** What every panel component receives from the Carton. */
export type SharedPanelProps = {
  dims: CartonDims;
  copy: CartonArtCopy;
  style: ArtStyle;
  finish: CartonFinish;
  grain: Texture;
  innerMaterial: Material;
  edgeMaterial: Material;
};

/** Pixel densities: detailed panels get more, back and bottom less. */
export const PANEL_DENSITY = { detailed: 1600, plain: 900 } as const;

type CartonPanelProps = Omit<ThreeElements["group"], "children"> & {
  name: string;
  geometry: BufferGeometry;
  /** Printed area in carton units, and its pixel density. */
  artWidth: number;
  artHeight: number;
  pxPerUnit: number;
  draw: PanelDraw;
  finish: CartonFinish;
  grain: Texture;
  innerMaterial: Material;
  edgeMaterial: Material;
  children?: ReactNode;
};

/**
 * One printed carton panel: shared geometry (walls and plates carry three
 * material groups: printed face, inner board, cut edge), its own artwork
 * texture and printed-board material, and the carton's shared inner and
 * edge materials.
 */
export function CartonPanel({
  name,
  geometry,
  artWidth,
  artHeight,
  pxPerUnit,
  draw,
  finish,
  grain,
  innerMaterial,
  edgeMaterial,
  children,
  ...group
}: CartonPanelProps) {
  const invalidate = useThree((s) => s.invalidate);
  const { widthPx, heightPx } = canvasSize(artWidth, artHeight, pxPerUnit);
  const map = useCanvasTexture(widthPx, heightPx, draw);
  const { printed } = useDisposable(() => ({ printed: createPrintedBoardMaterial(map, grain, finish) }));

  useEffect(() => {
    setMap(printed, map);
    applyFinish(printed, finish);
    invalidate();
  }, [printed, map, finish, invalidate]);

  return (
    <group name={name} {...group}>
      <mesh geometry={geometry} material={[printed, innerMaterial, edgeMaterial]} dispose={null} />
      {children}
    </group>
  );
}
