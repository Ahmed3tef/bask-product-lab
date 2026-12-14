"use client";

import { useThree } from "@react-three/fiber";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { TABLET_QUANTITY } from "../config/bottle.schema";
import { BOTTLE_UNITS_PER_MM, type BottleShape } from "../config/specs";
import type { TabletConfig, TabletShape } from "../config/tablet.schema";
import { useExperienceStore } from "../state/experienceStore";
import { packTabletsCached, selectTablets, validatePacking, type PackSpec, type TabletPlacement } from "../tablets/packTablets";
import { normalizeDimensions, tabletFootprint } from "../tablets/tabletModel";
import { useTablet } from "../tablets/useTablet";
import { createCavity } from "./bottleGeometry";

/** A stable id per bottle shape, for the packing cache key. */
const shapeIds = new WeakMap<BottleShape, number>();
let nextShapeId = 1;
function shapeId(shape: BottleShape): number {
  const known = shapeIds.get(shape);
  if (known !== undefined) return known;
  const id = nextShapeId++;
  shapeIds.set(shape, id);
  return id;
}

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
 *
 * Packing (see packTablets) runs only when the bottle or the tablet's shape
 * or size changes, outside the frame loop, and is cached; the quantity only
 * selects how many of the packed tablets are shown. Size changes are
 * deferred, so dragging a size slider stays responsive while the new
 * packing is computed. If the quantity exceeds what fits, the bottle shows
 * its safe capacity and reports it (tabletFill) instead of forcing tablets in.
 */
export function BottleContents({ shape, tablet, quantity }: BottleContentsProps) {
  const invalidate = useThree((s) => s.invalidate);
  const setTabletFill = useExperienceStore((s) => s.setTabletFill);
  const mesh = useRef<InstancedMesh>(null);

  // Shape and size are deferred together (as one primitive, as useDeferredValue needs), so
  // dragging a size slider stays responsive while the new packing is computed, and geometry,
  // scale and positions always come from the same values. Color and finish apply at once.
  const n = normalizeDimensions(tablet.shape, tablet.dimensions);
  const sizeKey = useDeferredValue(`${tablet.shape}|${n.length}|${n.width}|${n.thickness}`);
  const sized = useMemo(() => {
    const [shapeName, length, width, thickness] = sizeKey.split("|");
    return { shape: shapeName as TabletShape, dimensions: { length: +length, width: +width, thickness: +thickness } };
  }, [sizeKey]);

  const { geometry, material, dimensions, thicknessRatio } = useTablet({ ...tablet, ...sized, score: "none" }, "low");
  const cavity = useMemo(() => createCavity(shape), [shape]);
  const scale = dimensions.length * BOTTLE_UNITS_PER_MM;

  const spec = useMemo<PackSpec>(
    () => ({
      footprint: tabletFootprint(sized.shape, sized.dimensions, BOTTLE_UNITS_PER_MM),
      thickness: sized.dimensions.thickness * BOTTLE_UNITS_PER_MM,
      cavity,
      maxCount: TABLET_QUANTITY.max,
    }),
    [sized, cavity],
  );
  const result = useMemo(() => packTabletsCached(`${shapeId(shape)}|${sizeKey}`, spec), [shape, sizeKey, spec]);
  const placements = useMemo(() => selectTablets(result, quantity), [result, quantity]);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    writeInstances(mesh.current, placements, scale, thicknessRatio);
    invalidate();
  }, [placements, scale, thicknessRatio, geometry, invalidate]);

  // The InstancedMesh owns its instance-matrix GPU buffer, freed only by dispose();
  // R3F skips that here (dispose={null}: the geometry and material are shared),
  // so the mesh being replaced (new geometry) or unmounted is disposed here.
  useEffect(() => {
    const instanced = mesh.current;
    return () => void instanced?.dispose();
  }, [geometry]);

  useEffect(() => {
    setTabletFill({ shown: placements.length, requested: quantity, capacity: result.capacity, capped: result.capped });
  }, [placements.length, quantity, result, setTabletFill]);
  useEffect(() => () => setTabletFill(null), [setTabletFill]);

  // Development check: the packing must satisfy its own guarantees.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const problems = validatePacking(result.placements, spec);
    if (problems.length) console.warn(`Tablet packing: ${problems.length} problems`, problems.slice(0, 5));
  }, [result, spec]);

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
