"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import { BlisterPacks } from "../blister/BlisterPacks";
import { useArtworkFonts } from "../scene/fonts";
import { cartonCountText } from "../config/quantityText";
import { CARTON_SPECS } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import type { ArtStyle } from "./cartonArtwork";
import { CartonFlaps } from "./CartonFlaps";
import {
  cartonDims,
  createDustFlapGeometry,
  createPlateGeometry,
  createTuckFlapGeometry,
  createWallGeometry,
} from "./cartonGeometry";
import {
  applyFinish,
  createBoardEdgeMaterial,
  createInnerBoardMaterial,
  createPlainBoardMaterial,
} from "./cartonMaterials";
import type { SharedPanelProps } from "./CartonPanel";
import { BackPanel } from "./panels/BackPanel";
import { BottomPanel } from "./panels/BottomPanel";
import { FrontPanel } from "./panels/FrontPanel";
import { LeftPanel } from "./panels/LeftPanel";
import { RightPanel } from "./panels/RightPanel";

/**
 * Procedural folding carton (the "Medicine box"). Geometry is rebuilt only when dimensions or
 * edge style change (and the old geometry is disposed); artwork repaints
 * in place when copy, colors, typography or alignment change; the finish
 * updates the materials in place.
 *
 * Reuse: front and back share one wall geometry, left and right another;
 * inner board, cut edge, flap and braille materials are shared by every part.
 */
export function Carton() {
  const invalidate = useThree((s) => s.invalidate);
  const config = useConfiguratorStore((s) => s.carton);
  const tablet = useConfiguratorStore((s) => s.tablet);
  const { dimensions, edgeStyle, finish, text } = config;
  const fonts = useArtworkFonts();

  const dims = useMemo(() => cartonDims(dimensions, edgeStyle), [dimensions, edgeStyle]);

  const geometry = useMemo(
    () => ({
      frontBack: createWallGeometry(dims.W / 2, dims.D / 2, dims),
      sides: createWallGeometry(dims.D / 2, dims.W / 2, dims),
      top: createPlateGeometry(dims, "top"),
      bottom: createPlateGeometry(dims, "bottom"),
      tuck: createTuckFlapGeometry(dims),
      dust: createDustFlapGeometry(dims),
    }),
    [dims],
  );
  useEffect(
    () => () => {
      for (const g of Object.values(geometry)) g.dispose();
    },
    [geometry],
  );

  const shared = useDisposable(() => {
    const grain = createNoiseTexture(256, 13);
    grain.repeat.set(10, 10);
    return {
      grain,
      inner: createInnerBoardMaterial(grain),
      edge: createBoardEdgeMaterial(),
      plain: createPlainBoardMaterial(grain, finish),
    };
  });
  useEffect(() => {
    applyFinish(shared.plain, finish);
    invalidate();
  }, [shared, finish, invalidate]);

  const style = useMemo<ArtStyle>(
    () => ({
      main: text.primaryColor,
      secondary: text.accentColor,
      ink: CARTON_SPECS.colors.ink,
      paper: CARTON_SPECS.colors.board,
      family: fonts[text.typography].family,
      boldWeight: fonts[text.typography].bold,
      align: text.textAlign,
    }),
    [text.primaryColor, text.accentColor, text.typography, text.textAlign, fonts],
  );

  // Count lines come from the quantity, so the print always matches the packs inside.
  const artCopy = useMemo(() => {
    const { count, detail } = cartonCountText(config.quantity, config.blister);
    const { brandName, brandSubline, productName, highlight, description } = text;
    return { brandName, brandSubline, productName, highlight, description, count, countDetail: detail };
  }, [text, config.quantity, config.blister]);

  const panel: SharedPanelProps = {
    dims,
    copy: artCopy,
    style,
    finish,
    grain: shared.grain,
    innerMaterial: shared.inner,
    edgeMaterial: shared.edge,
  };

  return (
    <group name="Carton">
      <FrontPanel shared={panel} geometry={geometry.frontBack} brailleMaterial={shared.plain} />
      <BackPanel shared={panel} geometry={geometry.frontBack} />
      <RightPanel shared={panel} geometry={geometry.sides} />
      <LeftPanel shared={panel} geometry={geometry.sides} />
      <BottomPanel shared={panel} geometry={geometry.bottom} />
      <BlisterPacks dims={dims} tablet={tablet} blister={config.blister} quantity={config.quantity} />
      <CartonFlaps
        shared={panel}
        topGeometry={geometry.top}
        tuckGeometry={geometry.tuck}
        dustGeometry={geometry.dust}
        flapMaterial={shared.inner}
      />
    </group>
  );
}
