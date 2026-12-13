import { create } from "zustand";
import type { CameraPresetId } from "../config/catalog";

export type ViewerStatus = "loading" | "ready" | "context-lost" | "error";

type ExperienceState = {
  /** User preference; the effective value also respects reduced motion and dragging. */
  autoRotate: boolean;
  /** A camera move request. `nonce` lets the same preset be requested twice. */
  cameraRequest: { preset: CameraPresetId; nonce: number };
  /** True while the user drags or zooms. Auto-rotate pauses meanwhile. */
  isInteracting: boolean;
  /** Animation target for the carton flaps (driven in M4). */
  cartonOpen: boolean;
  viewerStatus: ViewerStatus;
  /**
   * How many tablets the 3D bottle actually shows vs. how many were asked
   * for (large tablets can fill the bottle before the quantity is reached).
   * Reported by the scene; null when no tablet bottle is shown.
   */
  tabletFill: { shown: number; requested: number } | null;
  /**
   * True while the user is editing a product's tablets. The scene brings
   * the tablets into view: the carton opens and lifts its front blister
   * pack, an opaque bottle previews as translucent.
   */
  tabletFocus: boolean;
  /** Blister packs shown vs. needed, and whether the cavity grid fits the card. Null off the carton. */
  cartonFill: { packs: number; needed: number; fits: boolean } | null;

  setAutoRotate: (on: boolean) => void;
  setTabletFill: (fill: { shown: number; requested: number } | null) => void;
  setTabletFocus: (on: boolean) => void;
  setCartonFill: (fill: { packs: number; needed: number; fits: boolean } | null) => void;
  requestCamera: (preset: CameraPresetId) => void;
  setInteracting: (on: boolean) => void;
  setCartonOpen: (open: boolean) => void;
  setViewerStatus: (status: ViewerStatus) => void;
};

/**
 * How we are looking at the product: view and animation intent.
 * Not persisted. Per-frame values live in refs inside useFrame, never here.
 */
export const useExperienceStore = create<ExperienceState>()((set) => ({
  autoRotate: true,
  cameraRequest: { preset: "threeQuarter", nonce: 0 },
  isInteracting: false,
  cartonOpen: false,
  viewerStatus: "loading",
  tabletFill: null,
  tabletFocus: false,
  cartonFill: null,

  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setTabletFill: (tabletFill) => set({ tabletFill }),
  setTabletFocus: (tabletFocus) => set({ tabletFocus }),
  setCartonFill: (cartonFill) => set({ cartonFill }),
  requestCamera: (preset) =>
    set((s) => ({ cameraRequest: { preset, nonce: s.cameraRequest.nonce + 1 } })),
  setInteracting: (isInteracting) => set({ isInteracting }),
  setCartonOpen: (cartonOpen) => set({ cartonOpen }),
  setViewerStatus: (viewerStatus) => set({ viewerStatus }),
}));
