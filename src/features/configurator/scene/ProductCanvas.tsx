"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { NeutralToneMapping } from "three";
import { Bottle } from "../bottle/Bottle";
import { Carton } from "../carton/Carton";
import { STUDIO } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
import { TabletShowcase } from "../tablets/TabletShowcase";
import { CameraController } from "./CameraController";
import { StudioBackdrop } from "./StudioBackdrop";
import { StudioLighting } from "./StudioLighting";

type Dpr = number | [number, number];
const FULL_DPR: Dpr = [1, 2];

/** Shows the context-lost overlay and clears it when the browser restores the context. */
function ContextLossWatcher() {
  const gl = useThree((s) => s.gl);
  const setViewerStatus = useExperienceStore((s) => s.setViewerStatus);
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (event: Event) => {
      event.preventDefault(); // allows the browser to restore the context
      setViewerStatus("context-lost");
    };
    const onRestored = () => setViewerStatus("ready");
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      setViewerStatus("loading");
    };
  }, [gl, setViewerStatus]);
  return null;
}

function ActiveProduct() {
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  switch (activeProduct) {
    case "bottle":
      return <Bottle />;
    case "carton":
      return <Carton />;
    case "tablet":
      return <TabletShowcase />;
  }
}

/**
 * The single WebGL canvas. Mounted once for the whole lab; switching products
 * swaps scene content, never the renderer. Renders on demand: frames are drawn
 * only while something moves.
 */
export default function ProductCanvas() {
  const [dpr, setDpr] = useState<Dpr>(FULL_DPR);
  const setViewerStatus = useExperienceStore((s) => s.setViewerStatus);

  return (
    <Canvas
      className="touch-none"
      frameloop="demand"
      dpr={dpr}
      camera={{ fov: 35, near: 0.05, far: 50, position: [0.9, 0.9, 2.5] }}
      gl={{ antialias: true }}
      onCreated={(state) => {
        // Khronos PBR Neutral: keeps white packaging white and brand colors true,
        // where the default ACES curve grays whites and shifts hues.
        state.gl.toneMapping = NeutralToneMapping;
        state.gl.toneMappingExposure = STUDIO.exposure;
        // Dev-only handle for inspecting the scene and renderer.info from the console.
        if (process.env.NODE_ENV === "development") {
          (window as unknown as { __productLab?: unknown }).__productLab = state;
        }
        setViewerStatus("ready");
      }}
    >
      <color attach="background" args={[STUDIO.background]} />
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(FULL_DPR)} />
      <ContextLossWatcher />
      <StudioBackdrop />
      <StudioLighting />
      <ActiveProduct />
      <CameraController />
    </Canvas>
  );
}
