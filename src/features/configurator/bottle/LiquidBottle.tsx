"use client";

import { useDisposable } from "@/shared/three/useDisposable";
import { LIQUID_BOTTLE } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import { BottleBody } from "./BottleBody";
import { BottleCap } from "./BottleCap";
import { BottleLabel } from "./BottleLabel";
import { BottleNeck } from "./BottleNeck";
import {
  createBottleBodyGeometry,
  createBottleNeckGeometry,
  createCapBodyGeometry,
  createCapRidgesGeometry,
  createLabelGeometry,
  createLiquidGeometry,
} from "./bottleGeometry";
import { createAmberGlassMaterial, createCapMaterial, createLiquidMaterial } from "./bottleMaterials";
import { LiquidContent } from "./LiquidContent";

/**
 * Amber glass bottle for liquid products. All geometry and materials are
 * built once per mount and shared: body and neck use one glass material,
 * cap body and ridges one cap material. Total: 6 meshes, 4 materials.
 */
export function LiquidBottle() {
  const copy = useConfiguratorStore((s) => s.bottle.labels.liquid);
  const inkColor = useConfiguratorStore((s) => s.bottle.inkColor);

  const r = useDisposable(() => ({
    bodyGeometry: createBottleBodyGeometry(LIQUID_BOTTLE),
    neckGeometry: createBottleNeckGeometry(LIQUID_BOTTLE),
    liquidGeometry: createLiquidGeometry(LIQUID_BOTTLE, LIQUID_BOTTLE.liquid),
    capBodyGeometry: createCapBodyGeometry(LIQUID_BOTTLE),
    capRidgesGeometry: createCapRidgesGeometry(LIQUID_BOTTLE),
    labelGeometry: createLabelGeometry(LIQUID_BOTTLE),
    glassMaterial: createAmberGlassMaterial(),
    liquidMaterial: createLiquidMaterial(),
    capMaterial: createCapMaterial(LIQUID_BOTTLE.colors.cap),
  }));

  return (
    <group name="LiquidBottle">
      <LiquidContent geometry={r.liquidGeometry} material={r.liquidMaterial} />
      <BottleBody geometry={r.bodyGeometry} material={r.glassMaterial} />
      <BottleNeck geometry={r.neckGeometry} material={r.glassMaterial} />
      <BottleLabel
        shape={LIQUID_BOTTLE}
        geometry={r.labelGeometry}
        copy={copy}
        inkColor={inkColor}
        paperColor={LIQUID_BOTTLE.colors.label}
      />
      <BottleCap bodyGeometry={r.capBodyGeometry} ridgesGeometry={r.capRidgesGeometry} material={r.capMaterial} />
    </group>
  );
}
