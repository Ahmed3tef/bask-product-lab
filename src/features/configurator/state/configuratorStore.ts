import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BlisterConfig } from "../config/blister.schema";
import type {
  BottleConfig,
  BottleLabelCopy,
  BottleVariant,
  TabletBottleConfig,
} from "../config/bottle.schema";
import type { CartonConfig, CartonCopy } from "../config/carton.schema";
import { DEFAULT_CONFIG } from "../config/defaults";
import type { LabConfig, ProductId } from "../config/product.schema";
import { parseLabConfig } from "../config/serialize";
import type { TabletConfig } from "../config/tablet.schema";

type ConfiguratorActions = {
  setActiveProduct: (id: ProductId) => void;
  updateBottle: (patch: Partial<Omit<BottleConfig, "labels" | "tabletBottle">>) => void;
  updateBottleLabel: (variant: BottleVariant, patch: Partial<BottleLabelCopy>) => void;
  updateTabletBottle: (patch: Partial<Omit<TabletBottleConfig, "tablet">>) => void;
  updateTabletBottleTablet: (patch: Partial<TabletConfig>) => void;
  updateCarton: (patch: Partial<Omit<CartonConfig, "copy" | "blister" | "tablet">>) => void;
  updateCartonCopy: (patch: Partial<CartonCopy>) => void;
  updateCartonBlister: (patch: Partial<BlisterConfig>) => void;
  updateCartonTablet: (patch: Partial<TabletConfig>) => void;
  updateTablet: (patch: Partial<TabletConfig>) => void;
  resetProduct: (id: ProductId) => void;
  loadConfig: (config: LabConfig) => void;
};

export type ConfiguratorState = LabConfig & ConfiguratorActions;

/** Plain serializable snapshot of the store (no actions). */
export function selectLabConfig(state: ConfiguratorState): LabConfig {
  const { schemaVersion, activeProduct, bottle, carton, tablet } = state;
  return { schemaVersion, activeProduct, bottle, carton, tablet };
}

/**
 * What the product is: serializable configuration only. Never put
 * three.js objects here. Persisted to localStorage, validated on load.
 */
export const useConfiguratorStore = create<ConfiguratorState>()(
  persist(
    (set) => ({
      ...DEFAULT_CONFIG,

      setActiveProduct: (activeProduct) => set({ activeProduct }),

      updateBottle: (patch) => set((s) => ({ bottle: { ...s.bottle, ...patch } })),

      updateBottleLabel: (variant, patch) =>
        set((s) => ({
          bottle: {
            ...s.bottle,
            labels: { ...s.bottle.labels, [variant]: { ...s.bottle.labels[variant], ...patch } },
          },
        })),

      updateTabletBottle: (patch) =>
        set((s) => ({ bottle: { ...s.bottle, tabletBottle: { ...s.bottle.tabletBottle, ...patch } } })),

      updateTabletBottleTablet: (patch) =>
        set((s) => ({
          bottle: {
            ...s.bottle,
            tabletBottle: { ...s.bottle.tabletBottle, tablet: { ...s.bottle.tabletBottle.tablet, ...patch } },
          },
        })),

      updateCarton: (patch) => set((s) => ({ carton: { ...s.carton, ...patch } })),

      updateCartonCopy: (patch) =>
        set((s) => ({ carton: { ...s.carton, copy: { ...s.carton.copy, ...patch } } })),

      updateCartonBlister: (patch) =>
        set((s) => ({ carton: { ...s.carton, blister: { ...s.carton.blister, ...patch } } })),

      updateCartonTablet: (patch) =>
        set((s) => ({ carton: { ...s.carton, tablet: { ...s.carton.tablet, ...patch } } })),

      updateTablet: (patch) => set((s) => ({ tablet: { ...s.tablet, ...patch } })),

      resetProduct: (id) => set({ [id]: DEFAULT_CONFIG[id] }),

      loadConfig: (config) => set(config),
    }),
    {
      name: "bask-product-lab:config",
      storage: createJSONStorage(() => localStorage),
      // Hydrated explicitly after mount so server and first client render match.
      skipHydration: true,
      partialize: selectLabConfig,
      merge: (persisted, current) => {
        const config = parseLabConfig(persisted);
        return config ? { ...current, ...config } : current;
      },
    },
  ),
);
