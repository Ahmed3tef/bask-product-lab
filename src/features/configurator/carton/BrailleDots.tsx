"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3, type Material } from "three";
import { CARTON_SPECS, CARTON_UNITS_PER_MM } from "../config/specs";
import { dotOffset } from "./braille";
import type { BrailleBlock } from "./cartonArtwork";
import type { CartonDims } from "./cartonGeometry";

const MAX_DOTS = 256;
const mm = CARTON_UNITS_PER_MM;
const B = CARTON_SPECS.braille;

/** One unit hemisphere (dome along +y), shared by every braille dot. */
const domeGeometry = new SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);

const _matrix = new Matrix4();
const _position = new Vector3();
const _scale = new Vector3(B.dotMm / 2 * mm, B.dotHeightMm * mm, B.dotMm / 2 * mm);
const _faceForward = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);

/** Writes the dot matrices for a braille block onto the front face. Returns the dot count. */
function writeDots(mesh: InstancedMesh, block: BrailleBlock, dims: CartonDims): number {
  const pitch = B.dotPitchMm * mm;
  const cell = B.cellPitchMm * mm;
  const line = B.linePitchMm * mm;
  // Printed-face coordinates start at the left 45° seam; the flat face starts π/4·r later.
  const flatStart = (Math.PI / 4) * dims.r;
  const toX = (s: number) => -dims.W / 2 + dims.r + (s - flatStart);
  const topY = dims.t + dims.wallHeight;
  let count = 0;
  block.lines.forEach((cells, li) => {
    const lineWidth = (cells.length - 1) * cell + pitch;
    const start = block.align === "center" ? block.x + (block.width - lineWidth) / 2 : block.x;
    cells.forEach((dots, ci) => {
      for (const dot of dots) {
        if (count >= MAX_DOTS) return;
        const [column, row] = dotOffset(dot);
        const s = start + ci * cell + column * pitch;
        const fromTop = block.y + B.dotMm * mm * 0.5 + li * line + row * pitch;
        _position.set(toX(s), topY - fromTop, dims.D / 2);
        _matrix.compose(_position, _faceForward, _scale);
        mesh.setMatrixAt(count++, _matrix);
      }
    });
  });
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return count;
}

/**
 * Embossed braille on the front panel: real raised domes (one InstancedMesh,
 * one draw call), so raking light catches them as on the reference.
 */
export function BrailleDots({ block, dims, material }: { block: BrailleBlock; dims: CartonDims; material: Material }) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    writeDots(mesh.current, block, dims);
    invalidate();
  }, [block, dims, invalidate]);

  // dispose={null} keeps the shared dome geometry and material; the mesh's own
  // instance buffer is freed here when the carton unmounts.
  useEffect(() => {
    const instanced = mesh.current;
    return () => void instanced?.dispose();
  }, []);

  return <instancedMesh ref={mesh} name="BrailleDots" args={[domeGeometry, material, MAX_DOTS]} dispose={null} />;
}
