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

  setAutoRotate: (on: boolean) => void;
  setTabletFill: (fill: { shown: number; requested: number } | null) => void;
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

  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setTabletFill: (tabletFill) => set({ tabletFill }),
  requestCamera: (preset) =>
    set((s) => ({ cameraRequest: { preset, nonce: s.cameraRequest.nonce + 1 } })),
  setInteracting: (isInteracting) => set({ isInteracting }),
  setCartonOpen: (cartonOpen) => set({ cartonOpen }),
  setViewerStatus: (viewerStatus) => set({ viewerStatus }),
}));
