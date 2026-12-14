"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Vector3, type Camera, type Group, type Material, type Object3D, type Texture, type WebGLRenderer } from "three";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { Bottle } from "../bottle/Bottle";
import { Carton } from "../carton/Carton";
import type { ViewId } from "../config/product.schema";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore, useTargetView } from "../state/experienceStore";
import { TabletShowcase } from "../tablets/TabletShowcase";
import { ORIENTATION_ANGLE, orientationPose, productSilhouette, type Orientation, type Silhouette } from "./orientation";

/** Seconds for one slide (out and in run together) and for tipping over / standing up. */
const SLIDE_DURATION = 0.85;
const ORIENT_DURATION = 0.75;
/** Shared with the camera, which re-frames in step with the stage. */
export const STAGE_TIMING = { slide: SLIDE_DURATION, orient: ORIENT_DURATION } as const;
/** Longest the slide waits for the incoming product's shaders before moving anyway. */
const COMPILE_TIMEOUT = 0.6;

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function View({ view }: { view: ViewId }) {
  switch (view) {
    case "bottle":
      return <Bottle />;
    case "carton":
      return <Carton />;
    case "tablet":
      return <TabletShowcase />;
  }
}

/** One mounted view: where it is along its slide axis, and where it is going. */
type Item = {
  axis: Vector3;
  offset: number;
  slide: { from: number; to: number; t: number } | null;
};

type Motion = {
  /** Orientation progress, 0 = upright, 1 = lying; eased into the angle. */
  progress: number;
  /** The incoming view, held at its start until its shaders are compiled. */
  waiting: { view: ViewId; elapsed: number; requested: boolean; ready: boolean } | null;
  settled: boolean;
};

/* Transform writes live outside the component (three objects are mutable by design). */

function placeSlide(group: Group | undefined, item: Item | undefined) {
  if (group && item) group.position.copy(item.axis).multiplyScalar(item.offset);
}

function placeOrientation(group: Group | undefined, silhouette: Silhouette | null, progress: number) {
  if (!group) return;
  if (!silhouette) {
    group.position.set(0, 0, 0);
    group.rotation.set(0, 0, 0);
    return;
  }
  const pose = orientationPose(silhouette, easeInOut(progress) * ORIENTATION_ANGLE.horizontal);
  group.position.set(0, pose.y, pose.z);
  group.rotation.set(pose.rotationX, 0, 0);
}

/** Starts (or redirects) a slide from where the item is now. */
function startSlide(item: Item, to: number) {
  item.slide = { from: item.offset, to, t: 0 };
}

/** Moves one slide forward; returns "done-in", "done-out" or null while moving. */
function advanceSlide(item: Item, dt: number): "in" | "out" | null {
  const slide = item.slide;
  if (!slide) return null;
  slide.t = Math.min(1, slide.t + dt / SLIDE_DURATION);
  item.offset = slide.from + (slide.to - slide.from) * easeInOut(slide.t);
  if (slide.t < 1) return null;
  item.offset = slide.to;
  item.slide = null;
  return slide.to === 0 ? "in" : "out";
}

function registerGroup(groups: Map<ViewId, Group>, view: ViewId, group: Group | null) {
  if (group) groups.set(view, group);
  else groups.delete(view);
}

/** The camera's right, flattened onto the floor: screen-left/right in world space. */
function screenRight(camera: Camera): Vector3 {
  camera.updateMatrixWorld();
  const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  right.y = 0;
  return right.lengthSq() > 1e-8 ? right.normalize() : right.set(1, 0, 0);
}

/** Far enough that a product of radius ≲ 1 starts and ends fully outside the view. */
function slideDistance(camera: Camera & { fov?: number; aspect?: number }, pivot: Vector3): number {
  const distance = camera.position.distanceTo(pivot);
  const halfWidth = distance * Math.tan(((camera.fov ?? 35) * Math.PI) / 360) * (camera.aspect ?? 1.6);
  return halfWidth + 1.1;
}

/**
 * Compiles the incoming product's shaders and uploads its textures before
 * it moves, so its first visible frames don't stall (a fresh MeshPhysical
 * program costs tens of milliseconds). Resolves even if compilation fails.
 */
function prepare(gl: WebGLRenderer, group: Object3D, camera: Camera, scene: Object3D): Promise<void> {
  group.traverse((object) => {
    const materials = (object as { material?: Material | Material[] }).material;
    for (const material of Array.isArray(materials) ? materials : materials ? [materials] : []) {
      for (const value of Object.values(material)) {
        if (value && (value as Texture).isTexture) gl.initTexture(value as Texture);
      }
    }
  });
  return gl.compileAsync(group, camera, scene as never).then(
    () => undefined,
    () => undefined,
  );
}

/**
 * The stage: bottle, box or the tablet on its own, with two motions.
 *
 * Switching slides: the current product moves out to the screen's left
 * while the next one comes in from the right, both at full size; the camera
 * re-frames meanwhile (CameraController). Both products stay mounted, each
 * with its own geometry, materials and textures, until the slide is over;
 * only then is the outgoing one unmounted, which disposes its resources.
 * Each view is mounted at most once: switching back mid-slide reverses the
 * same instance from where it is (it never jumps), and whatever else is on
 * stage leaves toward the side it's on, so products never cross.
 *
 * Orientation lays the box down on its back, front panel up (or stands it
 * up), resting on the floor at every angle (see orientation.ts). The bottle
 * always stands.
 *
 * One useFrame owns every stage transform; frames are requested only while
 * something moves. Reduced motion: switches and orientation apply at once.
 * stage.settled turns true when everything has stopped, which is when the
 * contact shadows re-bake (StudioLighting).
 */
export function ProductTransition() {
  const target = useTargetView();
  const reducedMotion = useReducedMotion();
  const orientation = useExperienceStore((s) => s.orientation);
  const setStage = useExperienceStore((s) => s.setStage);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const controls = useThree((s) => s.controls) as { target?: Vector3 } | null;

  const cartonDepth = useConfiguratorStore((s) => s.carton.dimensions.depth);
  const cartonHeight = useConfiguratorStore((s) => s.carton.dimensions.height);
  const silhouettes = useMemo(() => {
    const carton = { depth: cartonDepth, height: cartonHeight };
    return {
      bottle: productSilhouette("bottle", carton),
      carton: productSilhouette("carton", carton),
      tablet: productSilhouette("tablet", carton),
    } satisfies Record<ViewId, Silhouette | null>;
  }, [cartonDepth, cartonHeight]);

  // Mounted views, in mount order. A new target joins right away (render-time
  // update, so it mounts in the same commit); finished slides leave from useFrame.
  const [views, setViews] = useState<ViewId[]>([target]);
  const [previousTarget, setPreviousTarget] = useState(target);
  if (target !== previousTarget) {
    setPreviousTarget(target);
    setViews((current) => (reducedMotion ? [target] : current.includes(target) ? current : [...current, target]));
  }

  // Mutable bookkeeping: only effects, ref callbacks and useFrame touch it.
  const items = useRef(new Map<ViewId, Item>());
  const slideGroups = useRef(new Map<ViewId, Group>());
  const orientGroups = useRef(new Map<ViewId, Group>());
  const motion = useRef<Motion>({ progress: orientation === "horizontal" ? 1 : 0, waiting: null, settled: false });
  // What useFrame needs from the latest render.
  const live = useRef({ target, orientation: orientation as Orientation, silhouettes, reducedMotion });

  const applyAll = () => {
    for (const [view, item] of items.current) {
      placeSlide(slideGroups.current.get(view), item);
      placeOrientation(orientGroups.current.get(view), silhouettes[view], motion.current.progress);
    }
  };

  useLayoutEffect(() => {
    live.current = { target, orientation, silhouettes, reducedMotion };
  });

  // Silhouette changes (e.g. resizing a lying box) re-rest the product at once.
  useLayoutEffect(() => {
    for (const [view] of items.current) placeOrientation(orientGroups.current.get(view), silhouettes[view], motion.current.progress);
    invalidate();
  }, [silhouettes, invalidate]);

  // A new target: start (or redirect) the slide.
  useLayoutEffect(() => {
    const known = items.current;

    if (reducedMotion || known.size === 0) {
      // First mount, or reduced motion: the target simply is the stage.
      known.clear();
      known.set(target, { axis: new Vector3(1, 0, 0), offset: 0, slide: null });
      motion.current.waiting = null;
      motion.current.progress = live.current.orientation === "horizontal" ? 1 : 0;
      motion.current.settled = true;
      applyAll();
      setStage({ view: target, settled: true });
      invalidate();
      return;
    }

    const current = known.get(target);
    const othersMoving = [...known].some(([view, item]) => view !== target && (item.slide || item.offset !== 0));
    if (current && current.offset === 0 && !current.slide && !othersMoving) return;

    const axis = screenRight(camera);
    const distance = slideDistance(camera, controls?.target ?? new Vector3());
    for (const [view, item] of known) {
      if (view === target) continue;
      // Leave toward the side it's on (an item at rest leaves left), from where it is now.
      if (item.offset === 0) item.axis.copy(axis);
      startSlide(item, item.offset > 1e-6 ? distance : -distance);
    }
    if (current) {
      startSlide(current, 0);
    } else {
      known.set(target, { axis, offset: distance, slide: { from: distance, to: 0, t: 0 } });
      motion.current.waiting = { view: target, elapsed: 0, requested: false, ready: false };
    }
    motion.current.settled = false;
    applyAll();
    setStage({ view: target, settled: false });
    invalidate();
    // applyAll reads refs only; the slide is (re)started by target changes alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reducedMotion]);

  // Orientation: tip over / stand up (instantly with reduced motion).
  useLayoutEffect(() => {
    const goal = orientation === "horizontal" ? 1 : 0;
    if (motion.current.progress === goal) return;
    if (reducedMotion) motion.current.progress = goal;
    motion.current.settled = false;
    setStage({ view: live.current.target, settled: false });
    invalidate();
  }, [orientation, reducedMotion, setStage, invalidate]);

  useFrame((_, delta) => {
    const L = live.current;
    const dt = Math.min(delta, 0.05);
    let moving = false;

    // Orientation.
    const goal = L.orientation === "horizontal" ? 1 : 0;
    if (motion.current.progress !== goal) {
      const step = dt / ORIENT_DURATION;
      motion.current.progress = goal > motion.current.progress ? Math.min(goal, motion.current.progress + step) : Math.max(goal, motion.current.progress - step);
      moving = true;
    }

    // The incoming product waits, out of view, until its shaders are ready.
    let hold = false;
    const waiting = motion.current.waiting;
    if (waiting) {
      const group = slideGroups.current.get(waiting.view);
      if (group && !waiting.requested) {
        waiting.requested = true;
        void prepare(gl, group, camera, scene).then(() => {
          waiting.ready = true;
          invalidate();
        });
      }
      waiting.elapsed += dt;
      if (waiting.ready || waiting.elapsed >= COMPILE_TIMEOUT) motion.current.waiting = null;
      else hold = true;
      moving = true;
    }

    // Slides: every mounted view advances together (they start together, so they never cross).
    const finished: ViewId[] = [];
    if (!hold) {
      for (const [view, item] of items.current) {
        if (!item.slide) continue;
        moving = true;
        if (advanceSlide(item, dt) === "out") finished.push(view);
      }
    }

    for (const [view, item] of items.current) {
      placeSlide(slideGroups.current.get(view), item);
      placeOrientation(orientGroups.current.get(view), L.silhouettes[view], motion.current.progress);
    }

    if (finished.length) {
      for (const view of finished) items.current.delete(view);
      // Unmounting disposes the outgoing product's resources, now that it's out of view.
      setViews((current) => current.filter((view) => !finished.includes(view)));
    }

    if (moving) invalidate();
    else if (!motion.current.settled && items.current.size <= 1) {
      motion.current.settled = true;
      setStage({ view: L.target, settled: true });
    }
  });

  return (
    <group name="Stage">
      {views.map((view) => (
        <group key={view} name={`Stage:${view}`} ref={(group) => registerGroup(slideGroups.current, view, group)}>
          <group ref={(group) => registerGroup(orientGroups.current, view, group)}>
            <View view={view} />
          </group>
        </group>
      ))}
    </group>
  );
}
