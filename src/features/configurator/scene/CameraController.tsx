"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { VIEWS, viewFrame, type CameraPresetId, type ViewDefinition } from "../config/catalog";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore, useTargetView } from "../state/experienceStore";
import { canLieFlat, ORIENTATION_ANGLE, orientationPose, productSilhouette } from "./orientation";
import { STAGE_TIMING, easeInOut } from "./ProductTransition";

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
  lying = false,
) {
  const { azimuth, elevation, distance } = ((lying && def.lyingPresets) || def.presets)[presetId];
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
 * damp position and target together, re-framing for another product or
 * orientation is eased in step with the stage, and both cancel the moment the
 * user grabs the view; auto-rotate is frame-time based and pauses during and
 * after input.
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
  const orientation = useExperienceStore((s) => s.orientation);
  const lying = orientation === "horizontal" && canLieFlat(view);
  // Set when the orientation flips, so that re-framing is timed with the tip-over.
  const lyingChanged = useRef(false);
  const lastLying = useRef(lying);
  useLayoutEffect(() => {
    if (lastLying.current !== lying) lyingChanged.current = true;
    lastLying.current = lying;
  }, [lying]);
  const lifting = useExperienceStore((s) => s.tabletFocus) && view === "carton" && !lying;
  const frameScale = useConfiguratorStore((s) => viewFrame(s, view).scale) * (lifting ? 1.3 : 1);
  // Lying products keep their size (same framing distance) but sit lower: aim at the middle of their lying height.
  const targetY = useConfiguratorStore((s) => {
    if (lying) {
      const silhouette = productSilhouette(view, s.carton.dimensions);
      if (silhouette) return orientationPose(silhouette, ORIENTATION_ANGLE.horizontal).height / 2;
    }
    return viewFrame(s, view).targetY * (lifting ? 1.45 : 1);
  });
  const autoRotate = useExperienceStore((s) => s.autoRotate);
  const isInteracting = useExperienceStore((s) => s.isInteracting);
  const cameraRequest = useExperienceStore((s) => s.cameraRequest);
  const setInteracting = useExperienceStore((s) => s.setInteracting);
  const reducedMotion = useReducedMotion();

  // Preallocated: nothing is allocated in the frame loop.
  const goal = useRef({
    position: new Vector3(),
    target: new Vector3(),
    active: false,
    /** "damp": exponential approach (presets, resizing). "timed": eased, in step with the stage. */
    mode: "damp" as "damp" | "timed",
    from: { position: new Vector3(), target: new Vector3() },
    t: 0,
    duration: 1,
  });
  const offset = useRef(new Vector3());
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const placed = useRef(false);
  // The framing the camera was last aimed for, to scale the distance when it changes.
  const framing = useRef({ view, distance: def.presets.side.distance * frameScale });

  // Preset requests (Front / Side / Back / Reset): go to that view of the product.
  useEffect(() => {
    const g = goal.current;
    presetGoal(VIEWS[framing.current.view], cameraRequest.preset, frameScale, targetY, g.position, g.target, lastLying.current);
    const c = controls.current;
    if (!placed.current || reducedMotion) {
      camera.position.copy(g.position);
      c?.target.copy(g.target);
      c?.update();
      g.active = false;
      placed.current = true;
    } else {
      g.mode = "damp";
      g.active = true;
    }
    invalidate();
    // Only a new request starts a preset move; framing changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraRequest, reducedMotion, camera, invalidate]);

  // Framing changes (another product, lying down / standing up, resizing):
  // keep looking from where the user is looking (same direction, no swing
  // back to a preset), re-aim at the new center height and scale the
  // distance to the new product. Product and orientation switches move in
  // step with the stage's slide / tip (same duration and easing).
  useEffect(() => {
    const c = controls.current;
    const g = goal.current;
    const previous = framing.current;
    const distance = def.presets.side.distance * frameScale;
    framing.current = { view, distance };
    if (!c || !placed.current) return;

    if (lyingChanged.current) {
      // Laid down or stood up: from low and level you'd only see an edge of a box on its back,
      // so move to the current preset's view for the new pose.
      presetGoal(def, cameraRequest.preset, frameScale, targetY, g.position, g.target, lying);
    } else {
      g.target.set(def.target[0], targetY, def.target[2]);
      const direction = offset.current.subVectors(camera.position, c.target);
      const scaled = direction.length() * (distance / previous.distance);
      const clamped = Math.min(def.orbit.maxDistance * frameScale, Math.max(def.orbit.minDistance * frameScale, scaled));
      g.position.copy(g.target).add(direction.setLength(clamped));
    }

    if (reducedMotion) {
      camera.position.copy(g.position);
      c.target.copy(g.target);
      c.update();
      g.active = false;
    } else {
      const switched = previous.view !== view;
      g.mode = switched || lyingChanged.current ? "timed" : "damp";
      g.duration = switched ? STAGE_TIMING.slide : STAGE_TIMING.orient;
      g.from.position.copy(camera.position);
      g.from.target.copy(c.target);
      g.t = 0;
      g.active = true;
    }
    lyingChanged.current = false;
    invalidate();
    // The preset is read when the orientation flips, not followed (preset requests have their own effect).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, def, frameScale, targetY, reducedMotion, camera, invalidate]);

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

    if (g.active && g.mode === "timed") {
      g.t = Math.min(1, g.t + dt / g.duration);
      const e = easeInOut(g.t);
      camera.position.lerpVectors(g.from.position, g.position, e);
      c.target.lerpVectors(g.from.target, g.target, e);
      if (g.t >= 1) g.active = false;
      c.update();
      invalidate();
    } else if (g.active) {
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
