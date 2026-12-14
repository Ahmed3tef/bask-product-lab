"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useDisposable } from "@/shared/three/useDisposable";
import { bottleQuantityText } from "../config/quantityText";
import { LIQUID_BOTTLE } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import { BottleBody } from "./BottleBody";
import { BottleCap } from "./BottleCap";
import { BottleContents } from "./BottleContents";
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
import { createAmberGlassMaterial, createCapMaterial, createLiquidMaterial, setMaterialColor } from "./bottleMaterials";
import { LiquidContent } from "./LiquidContent";

/**
 * Amber glass bottle with a ribbed screw cap. Holds a liquid or loose
 * tablets; the clear glass shows either, tinted amber. Geometry and
 * materials are built once per mount and shared between parts; the cap
 * color updates its material in place.
 */
export function GlassBottle() {
  const invalidate = useThree((s) => s.invalidate);
  const bottle = useConfiguratorStore((s) => s.bottle);
  const capColor = bottle.glass.capColor;
  const tablet = useConfiguratorStore((s) => s.tablet);

  const r = useDisposable(() => ({
    bodyGeometry: createBottleBodyGeometry(LIQUID_BOTTLE),
    neckGeometry: createBottleNeckGeometry(LIQUID_BOTTLE),
    liquidGeometry: createLiquidGeometry(LIQUID_BOTTLE, LIQUID_BOTTLE.liquid),
    capBodyGeometry: createCapBodyGeometry(LIQUID_BOTTLE),
    capRidgesGeometry: createCapRidgesGeometry(LIQUID_BOTTLE),
    labelGeometry: createLabelGeometry(LIQUID_BOTTLE),
    glassMaterial: createAmberGlassMaterial(),
    liquidMaterial: createLiquidMaterial(),
    capMaterial: createCapMaterial(capColor),
  }));

  useEffect(() => {
    setMaterialColor(r.capMaterial, capColor);
    invalidate();
  }, [r, capColor, invalidate]);

  return (
    <group name="GlassBottle">
      {bottle.contents === "liquid" ? (
        <LiquidContent geometry={r.liquidGeometry} material={r.liquidMaterial} />
      ) : (
        <BottleContents shape={LIQUID_BOTTLE} tablet={tablet} quantity={bottle.quantity} />
      )}
      <BottleBody geometry={r.bodyGeometry} material={r.glassMaterial} />
      <BottleNeck geometry={r.neckGeometry} material={r.glassMaterial} />
      <BottleLabel
        shape={LIQUID_BOTTLE}
        geometry={r.labelGeometry}
        text={bottle.text}
        quantity={bottleQuantityText(bottle)}
        paperColor={bottle.labelColor}
        layout={bottle.layout}
      />
      <BottleCap bodyGeometry={r.capBodyGeometry} ridgesGeometry={r.capRidgesGeometry} material={r.capMaterial} />
    </group>
  );
}
