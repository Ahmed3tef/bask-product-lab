"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { BufferGeometry, Group, Material, Mesh } from "three";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { CARTON_OPEN_DURATION, cartonPose } from "../animations/cartonAnimations";
import { useExperienceStore } from "../state/experienceStore";
import type { SharedPanelProps } from "./CartonPanel";
import { TopPanel } from "./panels/TopPanel";

type CartonFlapsProps = {
  shared: SharedPanelProps;
  topGeometry: BufferGeometry;
  tuckGeometry: BufferGeometry;
  dustGeometry: BufferGeometry;
  flapMaterial: Material;
};

type Pose = { lid: Group | null; tuck: Mesh | null; dustLeft: Mesh | null; dustRight: Mesh | null };

function applyPose(refs: Pose, p: number) {
  const pose = cartonPose(p);
  if (refs.lid) refs.lid.rotation.x = pose.lid;
  if (refs.tuck) refs.tuck.rotation.x = pose.tuck;
  if (refs.dustLeft) refs.dustLeft.rotation.z = pose.dust;
  if (refs.dustRight) refs.dustRight.rotation.z = pose.dust;
}

/**
 * The opening parts: the lid (top panel + tuck flap) hinged at the back top
 * edge, and two dust flaps hinged at the top of the side walls. This
 * component is the only owner of their transforms: one progress value moves
 * toward `cartonOpen` at a constant rate and drives every angle through
 * cartonPose(). Frames are requested only while it is moving.
 */
export function CartonFlaps({ shared, topGeometry, tuckGeometry, dustGeometry, flapMaterial }: CartonFlapsProps) {
  const { dims } = shared;
  // Opens on request, and while the user edits the tablets (so the blister packs can be seen).
  const open = useExperienceStore((s) => s.cartonOpen || s.tabletFocus);
  const reducedMotion = useReducedMotion();
  const invalidate = useThree((s) => s.invalidate);

  const refs = useRef<Pose>({ lid: null, tuck: null, dustLeft: null, dustRight: null });
  const progress = useRef(open ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.current = open ? 1 : 0;
      applyPose(refs.current, progress.current);
    }
    invalidate();
  }, [open, reducedMotion, invalidate]);

  useFrame((_, delta) => {
    const target = open ? 1 : 0;
    const p = progress.current;
    if (p === target) return;
    const step = Math.min(delta, 0.1) / CARTON_OPEN_DURATION;
    progress.current = p < target ? Math.min(target, p + step) : Math.max(target, p - step);
    applyPose(refs.current, progress.current);
    invalidate();
  });

  // Initial pose (and after geometry changes remount the parts).
  useEffect(() => applyPose(refs.current, progress.current), [dims]);

  return (
    <>
      <group name="Lid" position={[0, dims.H, -dims.D / 2]} ref={(g) => void (refs.current.lid = g)}>
        <TopPanel shared={shared} geometry={topGeometry} />
        <mesh
          name="TuckFlap"
          geometry={tuckGeometry}
          material={flapMaterial}
          position={[0, -dims.t, dims.D - 2 * dims.t]}
          ref={(m) => void (refs.current.tuck = m)}
          dispose={null}
        />
      </group>
      <mesh
        name="DustFlapLeft"
        geometry={dustGeometry}
        material={flapMaterial}
        position={[-dims.W / 2 + dims.t, dims.H - 2 * dims.t, 0]}
        ref={(m) => void (refs.current.dustLeft = m)}
        dispose={null}
      />
      {/* Mirrored: rotated half a turn so it folds inward from the right wall. */}
      <group position={[dims.W / 2 - dims.t, dims.H - 2 * dims.t, 0]} rotation-y={Math.PI}>
        <mesh
          name="DustFlapRight"
          geometry={dustGeometry}
          material={flapMaterial}
          ref={(m) => void (refs.current.dustRight = m)}
          dispose={null}
        />
      </group>
    </>
  );
}
