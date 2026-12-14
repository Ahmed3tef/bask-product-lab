"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useDisposable } from "@/shared/three/useDisposable";
import { bottleQuantityText } from "../config/quantityText";
import { LIQUID_BOTTLE, TABLET_BOTTLE } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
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
  createInteriorGeometry,
  createLabelGeometry,
  createLiquidGeometry,
} from "./bottleGeometry";
import {
  createCapMaterial,
  createFrostedPlasticMaterial,
  createInteriorMaterial,
  createLiquidMaterial,
  createOpaquePlasticMaterial,
  setInteriorColor,
  setMaterialColor,
} from "./bottleMaterials";
import { LiquidContent } from "./LiquidContent";

const PLASTIC_LIQUID_COLOR = "#9A5A24";

/**
 * Molded plastic bottle (the white reference), frosted or opaque, holding a
 * liquid or loose tablets. Same geometry builders as the glass bottle, fed
 * with TABLET_BOTTLE data. Colors update the existing materials in place.
 *
 * Both plastic materials are built once and swapped. When opaque, nothing
 * inside is rendered (it couldn't be seen) — except while the user edits the
 * tablets, when the bottle previews as translucent so they stay visible.
 */
export function PlasticBottle() {
  const invalidate = useThree((s) => s.invalidate);
  const bottle = useConfiguratorStore((s) => s.bottle);
  const tablet = useConfiguratorStore((s) => s.tablet);
  const { plastic } = bottle;
  const tabletFocus = useExperienceStore((s) => s.tabletFocus);

  const r = useDisposable(() => ({
    bodyGeometry: createBottleBodyGeometry(TABLET_BOTTLE),
    neckGeometry: createBottleNeckGeometry(TABLET_BOTTLE),
    capBodyGeometry: createCapBodyGeometry(TABLET_BOTTLE),
    capRidgesGeometry: createCapRidgesGeometry(TABLET_BOTTLE),
    labelGeometry: createLabelGeometry(TABLET_BOTTLE),
    interiorGeometry: createInteriorGeometry(TABLET_BOTTLE),
    liquidGeometry: createLiquidGeometry(TABLET_BOTTLE, LIQUID_BOTTLE.liquid),
    frostedMaterial: createFrostedPlasticMaterial(plastic.bodyColor),
    opaqueMaterial: createOpaquePlasticMaterial(plastic.bodyColor),
    capMaterial: createCapMaterial(plastic.capColor),
    interiorMaterial: createInteriorMaterial(plastic.bodyColor),
    liquidMaterial: createLiquidMaterial(),
  }));

  useEffect(() => {
    // Behind frosted plastic the glass bottle's near-black liquid reads muddy; a syrup tone reads as liquid.
    setMaterialColor(r.liquidMaterial, PLASTIC_LIQUID_COLOR);
  }, [r]);

  useEffect(() => {
    setMaterialColor(r.frostedMaterial, plastic.bodyColor);
    setMaterialColor(r.opaqueMaterial, plastic.bodyColor);
    setMaterialColor(r.capMaterial, plastic.capColor);
    setInteriorColor(r.interiorMaterial, plastic.bodyColor);
    invalidate();
  }, [r, plastic.bodyColor, plastic.capColor, invalidate]);

  const tablets = bottle.contents === "tablets";
  const translucent = plastic.finish === "translucent" || (tablets && tabletFocus);
  const plasticMaterial = translucent ? r.frostedMaterial : r.opaqueMaterial;

  return (
    <group name="PlasticBottle">
      {translucent && (
        <>
          {/* Dim inner wall behind the contents (see createInteriorGeometry). */}
          <mesh name="BottleInterior" geometry={r.interiorGeometry} material={r.interiorMaterial} dispose={null} />
          {tablets ? (
            <BottleContents shape={TABLET_BOTTLE} tablet={tablet} quantity={bottle.quantity} />
          ) : (
            <LiquidContent geometry={r.liquidGeometry} material={r.liquidMaterial} />
          )}
        </>
      )}
      <BottleBody geometry={r.bodyGeometry} material={plasticMaterial} />
      <BottleNeck geometry={r.neckGeometry} material={plasticMaterial} />
      <BottleLabel
        shape={TABLET_BOTTLE}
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
