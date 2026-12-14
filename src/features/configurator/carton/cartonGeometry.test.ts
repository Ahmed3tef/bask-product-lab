import { describe, expect, test } from "vitest";
import { expectSoundGeometry } from "@/test/geometryChecks";
import { CARTON_DIMENSIONS_MM, type CartonConfig } from "../config/carton.schema";
import { CARTON_SPECS, CARTON_UNITS_PER_MM } from "../config/specs";
import {
  cartonDims,
  createDustFlapGeometry,
  createPlateGeometry,
  createTuckFlapGeometry,
  createWallGeometry,
  wallArtWidth,
} from "./cartonGeometry";

const close = (a: number, b: number, tolerance = 1e-6) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tolerance);
const u = CARTON_UNITS_PER_MM;

const SIZES: Record<string, CartonConfig["dimensions"]> = {
  reference: { width: 82, height: 120, depth: 50 },
  smallest: { width: CARTON_DIMENSIONS_MM.width.min, height: CARTON_DIMENSIONS_MM.height.min, depth: CARTON_DIMENSIONS_MM.depth.min },
  largest: { width: CARTON_DIMENSIONS_MM.width.max, height: CARTON_DIMENSIONS_MM.height.max, depth: CARTON_DIMENSIONS_MM.depth.max },
  "flat and wide": { width: CARTON_DIMENSIONS_MM.width.max, height: CARTON_DIMENSIONS_MM.height.min, depth: CARTON_DIMENSIONS_MM.depth.min },
};

describe("cartonDims", () => {
  test("millimetres to carton units, board and edge radius from the spec", () => {
    const d = cartonDims({ width: 82, height: 120, depth: 50 }, "crisp");
    close(d.W, 82 * u);
    close(d.H, 1); // 120 mm is the unit
    close(d.D, 50 * u);
    close(d.t, CARTON_SPECS.boardMm * u);
    close(d.r, CARTON_SPECS.edgeRadiusMm.crisp * u);
    close(d.wallHeight, d.H - 2 * d.t);
    expect(cartonDims({ width: 82, height: 120, depth: 50 }, "soft").r).toBeGreaterThan(d.r);
  });

  test("tuck flap never longer than most of the depth", () => {
    for (const size of Object.values(SIZES)) {
      const d = cartonDims(size, "crisp");
      expect(d.tuck).toBeLessThanOrEqual(d.D * 0.8 + 1e-12);
      close(d.dustFlap, d.D * CARTON_SPECS.dustFlapRatio);
    }
  });
});

describe.each(Object.entries(SIZES))("%s box", (_, size) => {
  describe.each(["crisp", "soft"] as const)("%s edges", (edge) => {
    const d = cartonDims(size, edge);

    test("front/back wall: sound, three material groups, spans the width and wall height", () => {
      const g = createWallGeometry(d.W / 2, d.D / 2, d);
      const { box, size: s } = expectSoundGeometry(g);
      expect(new Set(g.groups.map((group) => group.materialIndex))).toEqual(new Set([0, 1, 2]));
      close(box.min.y, d.t);
      close(box.max.y, d.t + d.wallHeight);
      // The wall reaches the 45° seam of each rounded corner: within the box width.
      expect(s.x).toBeLessThanOrEqual(d.W + 1e-9);
      expect(s.x).toBeGreaterThan(d.W - 2 * d.r);
      expect(g.getAttribute("uv")).toBeDefined();
    });

    test("printed width covers the flat face plus both half-arcs", () => {
      close(wallArtWidth(d.W / 2, d.r), d.W - 2 * d.r + (Math.PI / 2) * d.r);
    });

    test("top and bottom plates: sound, the footprint, one board thick", () => {
      for (const side of ["top", "bottom"] as const) {
        const g = createPlateGeometry(d, side);
        const { size: s } = expectSoundGeometry(g);
        close(s.x, d.W, 1e-6);
        close(s.z, d.D, 1e-6);
        close(s.y, d.t, 1e-6);
        expect(new Set(g.groups.map((group) => group.materialIndex))).toEqual(new Set([0, 1, 2]));
      }
    });

    test("flaps: sound, sized from the dims", () => {
      const tuck = expectSoundGeometry(createTuckFlapGeometry(d));
      close(tuck.size.y, d.tuck, 1e-6);
      close(tuck.size.x, d.W - 4 * d.t, 1e-6);
      const dust = expectSoundGeometry(createDustFlapGeometry(d));
      close(dust.size.y, d.dustFlap, 1e-6);
      close(dust.size.z, d.D - 4 * d.t, 1e-6);
    });
  });
});
