"use client";

import { BOTTLE_SPECS } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import { LiquidBottle } from "./LiquidBottle";

/** Picks the vessel from the product type: amber glass for liquids, white plastic for tablets. */
export function Bottle() {
  const variant = useConfiguratorStore((s) => s.bottle.variant);
  return variant === "liquid" ? <LiquidBottle /> : <TabletBottlePlaceholder />;
}

/**
 * Placeholder until the white tablet bottle is built: proportioned
 * primitives from the spec so framing and switching still work.
 */
function TabletBottlePlaceholder() {
  const spec = BOTTLE_SPECS.tablet;
  const { bodyRadius, bodyHeight, capRadius, capHeight, label } = spec;
  const labelHeight = label.yMax - label.yMin;

  return (
    <group>
      <mesh position={[0, bodyHeight / 2, 0]}>
        <cylinderGeometry args={[bodyRadius, bodyRadius, bodyHeight, 64]} />
        <meshStandardMaterial color={spec.colors.glass} roughness={spec.roughness.glass} />
      </mesh>
      <mesh position={[0, label.yMin + labelHeight / 2, 0]}>
        <cylinderGeometry args={[bodyRadius + 0.002, bodyRadius + 0.002, labelHeight, 64, 1, true]} />
        <meshStandardMaterial color={spec.colors.label} roughness={spec.roughness.label} />
      </mesh>
      <mesh position={[0, bodyHeight + capHeight / 2, 0]}>
        <cylinderGeometry args={[capRadius, capRadius, capHeight, 64]} />
        <meshStandardMaterial color={spec.colors.cap} roughness={spec.roughness.cap} />
      </mesh>
    </group>
  );
}
