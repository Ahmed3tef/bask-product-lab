"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { PRODUCTS } from "../config/catalog";
import { useConfiguratorStore } from "../state/configuratorStore";

/**
 * Studio rig from the spec: soft upper-front-left key, gentle right fill,
 * subtle rim. Reflections come from procedural Lightformers baked once
 * (no HDR download). Contact shadows are baked once per product shape.
 */
export function StudioLighting() {
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  // Re-bake the contact shadow only when the silhouette can change.
  const shadowKey = useConfiguratorStore(
    (s) => `${s.activeProduct}:${s.bottle.variant}:${s.carton.size}:${s.tablet.shape}`,
  );
  const { shadow } = PRODUCTS[activeProduct];

  return (
    <>
      <hemisphereLight args={["#F4F2EE", "#B8B4AC", 0.35]} />
      <directionalLight position={[-2.5, 4, 3]} intensity={1.4} />
      <directionalLight position={[3, 2, 2]} intensity={0.45} />
      <directionalLight position={[0, 3, -4]} intensity={0.7} />

      <Environment resolution={256} frames={1}>
        {/* The studio itself: light gray all round, so glossy surfaces never reflect black. */}
        <color attach="background" args={["#8f8d88"]} />
        {/* Key softbox: the bright strip on the upper-left of glossy surfaces. */}
        <Lightformer form="rect" intensity={7} position={[-3, 2.2, 2.2]} scale={[1.4, 5, 1]} target={[0, 0.5, 0]} />
        {/* Fill: a softer, dimmer strip on the right. */}
        <Lightformer form="rect" intensity={2.2} position={[3.2, 1.6, 1.8]} scale={[1.2, 4, 1]} target={[0, 0.5, 0]} />
        {/* Rim: separates the shoulder and cap from the backdrop. */}
        <Lightformer form="rect" intensity={2.5} position={[0, 3, -3]} scale={[4, 1.5, 1]} target={[0, 0.5, 0]} />
        {/* Overhead softbox: lifts the cap top and the top of the shoulder. */}
        <Lightformer form="rect" intensity={3} position={[0, 5, 0.5]} scale={[4, 4, 1]} target={[0, 0, 0]} />
      </Environment>

      <ContactShadows
        key={shadowKey}
        position={[0, 0.0005, 0]}
        scale={shadow.scale}
        far={shadow.far}
        blur={2.4}
        opacity={0.45}
        resolution={512}
        frames={1}
        color="#3A3530"
      />
    </>
  );
}
