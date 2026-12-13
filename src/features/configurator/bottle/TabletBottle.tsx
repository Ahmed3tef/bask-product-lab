"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { useDisposable } from "@/shared/three/useDisposable";
import { bottleQuantityText } from "../config/quantityText";
import { TABLET_BOTTLE } from "../config/specs";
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
} from "./bottleGeometry";
import {
  createCapMaterial,
  createFrostedPlasticMaterial,
  createInteriorMaterial,
  createOpaquePlasticMaterial,
  setInteriorColor,
  setMaterialColor,
} from "./bottleMaterials";

/**
 * White plastic bottle for tablet products. Same component tree and
 * geometry builders as the liquid bottle, fed with TABLET_BOTTLE data, plus
 * instanced tablets inside. Colors update the existing materials in place;
 * nothing is rebuilt when a color changes.
 *
 * Finish: both plastic materials are built once and swapped, so switching is
 * instant and each keeps its own compiled shader. When opaque, the contents
 * and the interior liner are not rendered at all (they couldn't be seen),
 * which also drops the transmission pass.
 */
export function TabletBottle() {
  const invalidate = useThree((s) => s.invalidate);
  const copy = useConfiguratorStore((s) => s.bottle.labels.tablet);
  const inkColor = useConfiguratorStore((s) => s.bottle.inkColor);
  const config = useConfiguratorStore((s) => s.bottle.tabletBottle);

  const r = useDisposable(() => ({
    bodyGeometry: createBottleBodyGeometry(TABLET_BOTTLE),
    neckGeometry: createBottleNeckGeometry(TABLET_BOTTLE),
    capBodyGeometry: createCapBodyGeometry(TABLET_BOTTLE),
    capRidgesGeometry: createCapRidgesGeometry(TABLET_BOTTLE),
    labelGeometry: createLabelGeometry(TABLET_BOTTLE),
    interiorGeometry: createInteriorGeometry(TABLET_BOTTLE),
    frostedMaterial: createFrostedPlasticMaterial(config.bodyColor),
    opaqueMaterial: createOpaquePlasticMaterial(config.bodyColor),
    capMaterial: createCapMaterial(config.capColor),
    interiorMaterial: createInteriorMaterial(config.bodyColor),
  }));

  useEffect(() => {
    setMaterialColor(r.frostedMaterial, config.bodyColor);
    setMaterialColor(r.opaqueMaterial, config.bodyColor);
    setMaterialColor(r.capMaterial, config.capColor);
    setInteriorColor(r.interiorMaterial, config.bodyColor);
    invalidate();
  }, [r, config.bodyColor, config.capColor, invalidate]);

  // While the user edits the tablets, an opaque bottle previews as translucent so they stay visible.
  const tabletFocus = useExperienceStore((s) => s.tabletFocus);
  const translucent = config.finish === "translucent" || tabletFocus;
  const plasticMaterial = translucent ? r.frostedMaterial : r.opaqueMaterial;

  // The printed quantity always matches the tablets inside; it can't be typed.
  const labelCopy = useMemo(() => ({ ...copy, footerRight: bottleQuantityText(config.quantity) }), [copy, config.quantity]);

  return (
    <group name="TabletBottle">
      {translucent && (
        <>
          {/* Dim inner wall behind the tablets (see createInteriorGeometry). */}
          <mesh name="BottleInterior" geometry={r.interiorGeometry} material={r.interiorMaterial} dispose={null} />
          <BottleContents shape={TABLET_BOTTLE} tablet={config.tablet} quantity={config.quantity} />
        </>
      )}
      <BottleBody geometry={r.bodyGeometry} material={plasticMaterial} />
      <BottleNeck geometry={r.neckGeometry} material={plasticMaterial} />
      <BottleLabel
        shape={TABLET_BOTTLE}
        geometry={r.labelGeometry}
        copy={labelCopy}
        inkColor={inkColor}
        paperColor={config.labelColor}
      />
      <BottleCap bodyGeometry={r.capBodyGeometry} ridgesGeometry={r.capRidgesGeometry} material={r.capMaterial} />
    </group>
  );
}
