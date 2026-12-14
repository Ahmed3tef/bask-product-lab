"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { captureProductImage } from "./captureProductImage";
import { registerExporter } from "./exportBridge";

type ControlsWithTarget = { target: Vector3 };

/** Registers the product exporter for the UI while the canvas is mounted. */
export function ImageExporter() {
  const get = useThree((s) => s.get);

  useEffect(
    () =>
      registerExporter(async (options) => {
        const { gl, scene, camera, controls, invalidate } = get();
        const subject = scene.getObjectByName("Stage");
        if (!subject) throw new Error("Nothing to export yet.");
        const target = (controls as unknown as ControlsWithTarget | null)?.target ?? new Vector3();
        try {
          return await captureProductImage(
            {
              gl,
              scene,
              camera: camera as PerspectiveCamera,
              target,
              subject,
              backdrop: scene.getObjectByName("StudioBackdrop"),
              shadows: scene.getObjectByName("StudioShadows"),
            },
            options,
          );
        } finally {
          // Redraw at screen size (this also shrinks the transmission buffer back).
          invalidate();
        }
      }),
    [get],
  );

  return null;
}
