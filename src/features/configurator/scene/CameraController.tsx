"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { VIEWS, viewFrame, type CameraPresetId, type ViewDefinition } from "../config/catalog";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore, useTargetView } from "../state/experienceStore";

const DEG = Math.PI / 180;
const UP = new Vector3(0, 1, 0);
/** Seconds of no input before auto-rotate resumes. */
const IDLE_RESUME = 2.5;
/** Radians per second. */
const AUTO_ROTATE_SPEED = 0.25;
/** Damping rate of preset moves (higher = faster). */
const TWEEN_LAMBDA = 5;

/** Preset camera goal, scaled to the product's current size (see productFrame). */
function presetGoal(
  def: ViewDefinition,
  presetId: CameraPresetId,
  scale: number,
  targetY: number,
  position: Vector3,
  target: Vector3,
) {
  const { azimuth, elevation, distance } = def.presets[presetId];
  const az = azimuth * DEG;
  const el = elevation * DEG;
  target.set(def.target[0], targetY, def.target[2]);
  position
    .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    .multiplyScalar(distance * scale)
    .add(target);
}

/**
 * Sole owner of the camera. OrbitControls handles drag and zoom; preset moves
 * damp position and target together and cancel the moment the user grabs the
 * view; auto-rotate is frame-time based and pauses during and after input.
 */
export function CameraController() {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);

  // Frame what the stage is heading to (product or tablet), so the camera
  // moves during the transition rather than after it.
  const view = useTargetView();
  const def = VIEWS[view];
  // Resizable views (the box, the tablet) re-frame as their size changes.
  // While the box's front blister pack is lifted out, frame the taller silhouette.
  const lifting = useExperienceStore((s) => s.tabletFocus) && view === "carton";
  const frameScale = useConfiguratorStore((s) => viewFrame(s, view).scale) * (lifting ? 1.3 : 1);
  const targetY = useConfiguratorStore((s) => viewFrame(s, view).targetY) * (lifting ? 1.45 : 1);
  const autoRotate = useExperienceStore((s) => s.autoRotate);
  const isInteracting = useExperienceStore((s) => s.isInteracting);
  const cameraRequest = useExperienceStore((s) => s.cameraRequest);
  const setInteracting = useExperienceStore((s) => s.setInteracting);
  const reducedMotion = useReducedMotion();

  // Preallocated: nothing is allocated in the frame loop.
  const goal = useRef({ position: new Vector3(), target: new Vector3(), active: false });
  const offset = useRef(new Vector3());
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const placed = useRef(false);

  // Product switch and preset requests both start a move. The first one snaps.
  useEffect(() => {
    const g = goal.current;
    presetGoal(def, cameraRequest.preset, frameScale, targetY, g.position, g.target);
    const c = controls.current;
    if (!placed.current || reducedMotion) {
      camera.position.copy(g.position);
      c?.target.copy(g.target);
      c?.update();
      g.active = false;
      placed.current = true;
    } else {
      g.active = true;
    }
    invalidate();
  }, [def, cameraRequest, frameScale, targetY, reducedMotion, camera, invalidate]);

  const rotating = autoRotate && !reducedMotion && !isInteracting;
  useEffect(() => {
    if (rotating) invalidate();
  }, [rotating, invalidate]);

  useEffect(() => () => clearTimeout(idleTimer.current), []);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const g = goal.current;
    const dt = Math.min(delta, 0.1); // avoid jumps after a hidden tab

    if (g.active) {
      const k = 1 - Math.exp(-TWEEN_LAMBDA * dt);
      camera.position.lerp(g.position, k);
      c.target.lerp(g.target, k);
      if (camera.position.distanceToSquared(g.position) < 1e-6 && c.target.distanceToSquared(g.target) < 1e-6) {
        camera.position.copy(g.position);
        c.target.copy(g.target);
        g.active = false;
      }
      c.update();
      invalidate();
    } else if (rotating) {
      offset.current.subVectors(camera.position, c.target).applyAxisAngle(UP, AUTO_ROTATE_SPEED * dt);
      camera.position.addVectors(c.target, offset.current);
      c.update();
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={def.orbit.minDistance * frameScale}
      maxDistance={def.orbit.maxDistance * frameScale}
      maxPolarAngle={def.orbit.maxPolarAngle}
      onStart={() => {
        goal.current.active = false;
        clearTimeout(idleTimer.current);
        setInteracting(true);
      }}
      onEnd={() => {
        clearTimeout(idleTimer.current);
        idleTimer.current = setTimeout(() => setInteracting(false), IDLE_RESUME * 1000);
      }}
    />
  );
}
