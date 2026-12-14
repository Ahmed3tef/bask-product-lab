"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BoxGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { useDisposable } from "@/shared/three/useDisposable";
import type { BlisterConfig } from "../config/blister.schema";
import { CARTON_OPEN_DURATION } from "../animations/cartonAnimations";
import { CARTON_PACKS } from "../config/carton.schema";
import { cartonPackCount } from "../config/quantityText";
import { CARTON_UNITS_PER_MM } from "../config/specs";
import type { TabletConfig } from "../config/tablet.schema";
import type { CartonDims } from "../carton/cartonGeometry";
import { useExperienceStore } from "../state/experienceStore";
import { getTabletGeometry } from "../tablets/TabletGeometry";
import { useTablet } from "../tablets/useTablet";
import { blisterLayout, type BlisterLayout } from "./blisterLayout";

const mm = CARTON_UNITS_PER_MM;
const MAX_CELLS = CARTON_PACKS.max * 3 * 6; // max packs × max rows × max columns

/** Unit card, scaled per instance. */
const cardGeometry = new BoxGeometry(1, 1, 1);

// Scratch objects: matrices are written without allocating.
const _m = new Matrix4();
const _p = new Vector3();
const _s = new Vector3();
const _q = new Quaternion();
const _orient = new Quaternion();
const _layFlat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const _turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);

/** Seconds: wait for the lid to open before lifting, then lift. */
const LIFT_DELAY = 0.75;
const LIFT_DURATION = 0.6;
const ease = (x: number) => 1 - Math.pow(1 - x, 3);

type Meshes = { cards: InstancedMesh | null; cavities: InstancedMesh | null; tablets: InstancedMesh | null };

function writePacks(meshes: Meshes, layout: BlisterLayout, packs: number, inner: { depth: number; floorY: number }, lift: number) {
  const { cards, cavities, tablets } = meshes;
  if (!cards || !cavities || !tablets) return;
  const { card, cells, tablet, cavity, pitch, rotated } = layout;
  const cavityHeight = (cavity.heightRatio / 2) * cavity.length;
  // Front pack: its cavity tops sit 1 mm behind the front wall.
  const frontZ = inner.depth / 2 - mm - cavityHeight - card.thickness / 2;
  const baseY = inner.floorY + mm + card.height / 2;
  // Tablets lie flat on the card (thickness toward the front), turned if the layout says so.
  _orient.copy(_layFlat);
  if (rotated) _orient.multiply(_turn);

  let cell = 0;
  for (let i = 0; i < packs; i++) {
    const z = frontZ - i * pitch;
    const y = baseY + (i === 0 ? ease(lift) * card.height * 0.7 : 0);
    cards.setMatrixAt(i, _m.compose(_p.set(0, y, z), _q.identity(), _s.set(card.width, card.height, card.thickness)));
    const face = z + card.thickness / 2;
    for (const [cx, cy] of cells) {
      cavities.setMatrixAt(cell, _m.compose(_p.set(cx, y + cy, face), _orient, _s.setScalar(cavity.length)));
      tablets.setMatrixAt(cell, _m.compose(_p.set(cx, y + cy, face + 0.05 * mm), _orient, _s.setScalar(tablet.length)));
      cell++;
    }
  }
  cards.count = packs;
  cavities.count = cell;
  tablets.count = cell;
  for (const mesh of [cards, cavities, tablets]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
}

type BlisterPacksProps = {
  dims: CartonDims;
  tablet: TabletConfig;
  blister: BlisterConfig;
  quantity: number;
};

/**
 * Blister packs standing inside the carton: foil cards, clear PVC cavities
 * shaped by the same tablet generator (top half, slightly larger), and the
 * configured tablets. While the user edits the tablets, the carton opens
 * and the front pack lifts out so they can be seen.
 */
export function BlisterPacks({ dims, tablet, blister, quantity }: BlisterPacksProps) {
  const invalidate = useThree((s) => s.invalidate);
  const focus = useExperienceStore((s) => s.tabletFocus);
  // The packs are invisible inside a closed box, yet they are ~96% of its
  // triangles. Draw them only while the box is open (or lifting), and keep
  // them until the lid has finished closing.
  const boxOpen = useExperienceStore((s) => s.cartonOpen || s.tabletFocus);
  const [contentsVisible, setContentsVisible] = useState(boxOpen);
  useEffect(() => {
    if (boxOpen) {
      const show = setTimeout(() => setContentsVisible(true), 0);
      return () => clearTimeout(show);
    }
    const hide = setTimeout(() => setContentsVisible(false), (CARTON_OPEN_DURATION + 0.15) * 1000);
    return () => clearTimeout(hide);
  }, [boxOpen]);
  const setCartonFill = useExperienceStore((s) => s.setCartonFill);
  const reducedMotion = useReducedMotion();

  const inner = useMemo(
    () => ({ width: dims.W - 2 * dims.t, height: dims.wallHeight, depth: dims.D - 2 * dims.t, floorY: dims.t }),
    [dims],
  );
  const layout = useMemo(() => blisterLayout(inner, tablet, blister), [inner, tablet, blister]);
  const needed = cartonPackCount(quantity, blister);
  const packs = Math.min(needed, layout.capacity, CARTON_PACKS.max);

  const tabletRes = useTablet(tablet, "medium");
  const cavityGeometry = getTabletGeometry({
    shape: tablet.shape,
    proportions: { widthRatio: layout.cavity.widthRatio, thicknessRatio: layout.cavity.heightRatio },
    score: "none",
    detail: "medium",
    part: "top",
  });

  const { foil, pvc } = useDisposable(() => ({
    foil: new MeshStandardMaterial({ color: new Color("#d5d9dd"), metalness: 1, roughness: 0.32 }),
    // Thin thermoformed PVC: clear, glossy, slightly visible.
    pvc: new MeshPhysicalMaterial({
      color: new Color("#ffffff"),
      metalness: 0,
      roughness: 0.12,
      transparent: true,
      opacity: 0.28,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    }),
  }));
  useEffect(() => {
    applyFoil(foil, blister.foil);
    invalidate();
  }, [foil, blister.foil, invalidate]);

  const meshes = useRef<Meshes>({ cards: null, cavities: null, tablets: null });
  const lift = useRef(0);
  const delay = useRef(0);

  useLayoutEffect(() => {
    writePacks(meshes.current, layout, packs, inner, lift.current);
    invalidate();
  }, [layout, packs, inner, tabletRes.geometry, cavityGeometry, invalidate]);

  // Instanced meshes own GPU buffers for their instance matrices, freed only by
  // InstancedMesh.dispose(). With dispose={null} (geometry and materials are
  // shared) R3F never calls it, so each replaced or unmounted mesh is disposed
  // here; this frees the instance buffers and nothing shared.
  useEffect(() => {
    const cards = meshes.current.cards;
    return () => void cards?.dispose();
  }, []);
  useEffect(() => {
    const tablets = meshes.current.tablets;
    return () => void tablets?.dispose();
  }, [tabletRes.geometry]);
  useEffect(() => {
    const cavities = meshes.current.cavities;
    return () => void cavities?.dispose();
  }, [cavityGeometry]);

  useEffect(() => {
    setCartonFill({ packs, needed, fits: layout.fits });
  }, [packs, needed, layout.fits, setCartonFill]);
  useEffect(() => () => setCartonFill(null), [setCartonFill]);

  useEffect(() => {
    if (reducedMotion) {
      lift.current = focus ? 1 : 0;
      writePacks(meshes.current, layout, packs, inner, lift.current);
    }
    invalidate();
  }, [focus, reducedMotion, layout, packs, inner, invalidate]);

  useFrame((_, delta) => {
    const target = focus ? 1 : 0;
    if (lift.current === target) {
      delay.current = 0;
      return;
    }
    const dt = Math.min(delta, 0.1);
    if (target === 1 && delay.current < LIFT_DELAY) {
      delay.current += dt;
      invalidate();
      return;
    }
    const step = dt / LIFT_DURATION;
    lift.current = target > lift.current ? Math.min(1, lift.current + step) : Math.max(0, lift.current - step);
    writePacks(meshes.current, layout, packs, inner, lift.current);
    invalidate();
  });

  return (
    <group name="BlisterPacks" visible={contentsVisible}>
      <instancedMesh
        ref={(m) => void (meshes.current.cards = m)}
        name="BlisterFoil"
        args={[cardGeometry, foil, CARTON_PACKS.max]}
        dispose={null}
      />
      <instancedMesh
        key={tabletRes.geometry.uuid}
        ref={(m) => void (meshes.current.tablets = m)}
        name="BlisterTablets"
        args={[tabletRes.geometry, tabletRes.material, MAX_CELLS]}
        dispose={null}
      />
      <instancedMesh
        key={cavityGeometry.uuid}
        ref={(m) => void (meshes.current.cavities = m)}
        name="TabletCavities"
        args={[cavityGeometry, pvc, MAX_CELLS]}
        renderOrder={1}
        dispose={null}
      />
    </group>
  );
}

function applyFoil(material: MeshStandardMaterial, foil: BlisterConfig["foil"]) {
  if (foil === "silver") {
    material.color.set("#d5d9dd");
    material.metalness = 1;
    material.roughness = 0.32;
  } else {
    material.color.set("#f2f2ef");
    material.metalness = 0;
    material.roughness = 0.6;
  }
}
