import { create } from "zustand";
import type { CameraPresetId } from "../config/catalog";
import type { ViewId } from "../config/product.schema";
import type { Orientation } from "../scene/orientation";
import { hasTablets, useConfiguratorStore } from "./configuratorStore";

export type ViewerStatus = "loading" | "ready" | "context-lost" | "error";

/** Tablets the bottle shows vs. asked for, and its safe capacity for the current tablet. */
export type TabletFill = {
  shown: number;
  requested: number;
  /** Most tablets of this shape and size that fit without overlapping (at most the quantity limit). */
  capacity: number;
  /** True when even the quantity limit fits (the real capacity is higher). */
  capped: boolean;
};

type ExperienceState = {
  /** User preference; the effective value also respects reduced motion and dragging. */
  autoRotate: boolean;
  /** A camera move request. `nonce` lets the same preset be requested twice. */
  cameraRequest: { preset: CameraPresetId; nonce: number };
  /** True while the user drags or zooms. Auto-rotate pauses meanwhile. */
  isInteracting: boolean;
  /** Animation target for the box flaps. */
  cartonOpen: boolean;
  viewerStatus: ViewerStatus;
  /**
   * How many tablets the 3D bottle actually shows vs. how many were asked
   * for, and how many fit (large tablets fill the bottle before the
   * quantity limit; the bottle never shows more than fit).
   * Reported by the scene; null when no tablet bottle is shown.
   */
  tabletFill: TabletFill | null;
  /**
   * True while the user is editing the tablets. The scene brings them into
   * view: the box opens and lifts its front blister pack, an opaque bottle
   * previews as translucent.
   */
  tabletFocus: boolean;
  /** Blister packs shown vs. needed, and whether the cavity grid fits the card. Null off the box. */
  cartonFill: { packs: number; needed: number; fits: boolean } | null;
  /**
   * Upright, or lying on its side. How the product is presented, not what
   * it is, so it isn't saved with the configuration. The tablet view ignores it.
   */
  orientation: Orientation;
  /** "Show tablet": the stage shows the tablet on its own instead of the product. */
  showTablet: boolean;
  /**
   * What the stage is transitioning to, and whether it has arrived (slide
   * and orientation finished). Shadows fade out while unsettled and re-bake
   * once the product has settled in place.
   */
  stage: { view: ViewId; settled: boolean };

  setAutoRotate: (on: boolean) => void;
  setTabletFill: (fill: TabletFill | null) => void;
  setTabletFocus: (on: boolean) => void;
  setCartonFill: (fill: { packs: number; needed: number; fits: boolean } | null) => void;
  setShowTablet: (on: boolean) => void;
  setOrientation: (orientation: Orientation) => void;
  setStage: (stage: { view: ViewId; settled: boolean }) => void;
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
  cameraRequest: { preset: "side", nonce: 0 },
  isInteracting: false,
  cartonOpen: false,
  viewerStatus: "loading",
  tabletFill: null,
  tabletFocus: false,
  cartonFill: null,
  showTablet: false,
  orientation: "upright",
  stage: { view: "bottle", settled: false },

  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setTabletFill: (tabletFill) => set({ tabletFill }),
  setTabletFocus: (tabletFocus) => set({ tabletFocus }),
  setCartonFill: (cartonFill) => set({ cartonFill }),
  setShowTablet: (showTablet) => set({ showTablet }),
  setOrientation: (orientation) => set({ orientation }),
  setStage: (stage) => set({ stage }),
  requestCamera: (preset) =>
    set((s) => ({ cameraRequest: { preset, nonce: s.cameraRequest.nonce + 1 } })),
  setInteracting: (isInteracting) => set({ isInteracting }),
  setCartonOpen: (cartonOpen) => set({ cartonOpen }),
  setViewerStatus: (viewerStatus) => set({ viewerStatus }),
}));

/**
 * What the stage should show now: the tablet when "Show tablet" is on and
 * the product holds tablets, otherwise the active product.
 */
export function useTargetView(): ViewId {
  const product = useConfiguratorStore((s) => s.activeProduct);
  const tablets = useConfiguratorStore(hasTablets);
  const showTablet = useExperienceStore((s) => s.showTablet);
  return showTablet && tablets ? "tablet" : product;
}
