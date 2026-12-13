"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { TABLET_QUANTITY } from "../config/bottle.schema";
import { BOTTLE_UNITS_PER_MM, type BottleShape } from "../config/specs";
import type { TabletConfig } from "../config/tablet.schema";
import { useExperienceStore } from "../state/experienceStore";
import { packTablets, type TabletPlacement } from "../tablets/packTablets";
import { useTablet } from "../tablets/useTablet";
import { createCavityRadiusFn } from "./bottleGeometry";

// Scratch objects for writing instance matrices (no per-instance allocation).
const _matrix = new Matrix4();
const _offset = new Matrix4();
const _position = new Vector3();
const _scale = new Vector3();
const _yaw = new Quaternion();
const _tilt = new Quaternion();
const _axisY = new Vector3(0, 1, 0);
const _axis = new Vector3();

/**
 * Writes one matrix per placement. Tablet geometry has its origin at the
 * bottom center, so each instance is shifted to rotate about its middle.
 */
function writeInstances(mesh: InstancedMesh, placements: TabletPlacement[], scale: number, thicknessRatio: number) {
  _offset.makeTranslation(0, -thicknessRatio / 2, 0);
  _scale.setScalar(scale);
  placements.forEach((p, i) => {
    _yaw.setFromAxisAngle(_axisY, p.yaw);
    _axis.set(Math.cos(p.tiltDirection), 0, Math.sin(p.tiltDirection));
    _tilt.setFromAxisAngle(_axis, p.tilt).multiply(_yaw);
    _position.set(p.x, p.y, p.z);
    _matrix.compose(_position, _tilt, _scale).multiply(_offset);
    mesh.setMatrixAt(i, _matrix);
  });
  mesh.count = placements.length;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

type BottleContentsProps = {
  shape: BottleShape;
  tablet: TabletConfig;
  quantity: number;
};

/**
 * Tablets inside the bottle: one InstancedMesh (one draw call for up to 150
 * tablets) using the shared tablet geometry at low detail. Behind the
 * frosted wall a score groove is invisible, so low detail omits it.
 */
export function BottleContents({ shape, tablet, quantity }: BottleContentsProps) {
  const invalidate = useThree((s) => s.invalidate);
  const setTabletFill = useExperienceStore((s) => s.setTabletFill);
  const mesh = useRef<InstancedMesh>(null);

  const { geometry, material, dimensions, thicknessRatio } = useTablet({ ...tablet, score: "none" }, "low");
  const radiusAt = useMemo(() => createCavityRadiusFn(shape), [shape]);
  const scale = dimensions.length * BOTTLE_UNITS_PER_MM;

  const placements = useMemo(
    () =>
      packTablets({
        count: quantity,
        span: scale,
        thickness: thicknessRatio * scale,
        radiusAt,
        floorY: shape.wall.base,
        maxY: shape.shoulder[shape.shoulder.length - 1][1] - 0.04,
      }),
    [quantity, scale, thicknessRatio, radiusAt, shape],
  );

  useLayoutEffect(() => {
    if (!mesh.current) return;
    writeInstances(mesh.current, placements, scale, thicknessRatio);
    invalidate();
  }, [placements, scale, thicknessRatio, geometry, invalidate]);

  useEffect(() => {
    setTabletFill({ shown: placements.length, requested: quantity });
  }, [placements.length, quantity, setTabletFill]);
  useEffect(() => () => setTabletFill(null), [setTabletFill]);

  return (
    <instancedMesh
      // A new geometry (shape or proportions) needs a new InstancedMesh; capacity stays fixed.
      key={geometry.uuid}
      ref={mesh}
      name="BottleContents"
      args={[geometry, material, TABLET_QUANTITY.max]}
      dispose={null}
    />
  );
}
