import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BlisterConfig } from "../config/blister.schema";
import type { BottleConfig } from "../config/bottle.schema";
import type { CartonConfig } from "../config/carton.schema";
import { DEFAULT_CONFIG } from "../config/defaults";
import type { LabelLayout, LogoAsset, LogoPlacement } from "../config/logo.schema";
import type { LabConfig, ProductId } from "../config/product.schema";
import { parseLabConfig } from "../config/serialize";
import type { TabletConfig } from "../config/tablet.schema";
import type { ProductText } from "../config/text.schema";

type ConfiguratorActions = {
  setActiveProduct: (id: ProductId) => void;
  updateBottle: (patch: Partial<Omit<BottleConfig, "glass" | "plastic" | "text" | "layout">>) => void;
  updateBottleGlass: (patch: Partial<BottleConfig["glass"]>) => void;
  updateBottlePlastic: (patch: Partial<BottleConfig["plastic"]>) => void;
  updateCarton: (patch: Partial<Omit<CartonConfig, "text" | "blister" | "layout">>) => void;
  updateCartonBlister: (patch: Partial<BlisterConfig>) => void;
  /** Text and its styling, for either product. */
  updateText: (product: ProductId, patch: Partial<ProductText>) => void;
  /** Which text blocks print, for either product. */
  updateLayout: (product: ProductId, patch: Partial<Omit<LabelLayout, "logo">>) => void;
  /** Where either product prints the logo. */
  updateLogoPlacement: (product: ProductId, patch: Partial<LogoPlacement>) => void;
  /** The shared brand logo (already validated and processed). Null removes it. */
  setLogo: (logo: LogoAsset | null) => void;
  /** The one shared tablet. */
  updateTablet: (patch: Partial<TabletConfig>) => void;
  resetProduct: (id: ProductId) => void;
  loadConfig: (config: LabConfig) => void;
};

export type ConfiguratorState = LabConfig & ConfiguratorActions;

/** Plain serializable snapshot of the store (no actions). */
export function selectLabConfig(state: ConfiguratorState): LabConfig {
  const { schemaVersion, activeProduct, bottle, carton, tablet, logo } = state;
  return { schemaVersion, activeProduct, bottle, carton, tablet, logo };
}

/**
 * localStorage that never throws. The logo (capped at LOGO_LIMITS.dataUrlChars)
 * keeps a save well under the browser quota, but if storage is full anyway,
 * the session keeps working and simply isn't saved.
 */
const quotaSafeLocalStorage: Storage = {
  get length() {
    return localStorage.length;
  },
  clear: () => localStorage.clear(),
  key: (index) => localStorage.key(index),
  getItem: (key) => localStorage.getItem(key),
  removeItem: (key) => localStorage.removeItem(key),
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("Configuration not saved: browser storage is full.", error);
    }
  },
};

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

      updateBottleGlass: (patch) =>
        set((s) => ({ bottle: { ...s.bottle, glass: { ...s.bottle.glass, ...patch } } })),

      updateBottlePlastic: (patch) =>
        set((s) => ({ bottle: { ...s.bottle, plastic: { ...s.bottle.plastic, ...patch } } })),

      updateCarton: (patch) => set((s) => ({ carton: { ...s.carton, ...patch } })),

      updateCartonBlister: (patch) =>
        set((s) => ({ carton: { ...s.carton, blister: { ...s.carton.blister, ...patch } } })),

      updateText: (product, patch) =>
        set((s) => ({ [product]: { ...s[product], text: { ...s[product].text, ...patch } } })),

      updateLayout: (product, patch) =>
        set((s) => ({ [product]: { ...s[product], layout: { ...s[product].layout, ...patch } } })),

      updateLogoPlacement: (product, patch) =>
        set((s) => ({
          [product]: { ...s[product], layout: { ...s[product].layout, logo: { ...s[product].layout.logo, ...patch } } },
        })),

      setLogo: (logo) => set({ logo }),

      updateTablet: (patch) => set((s) => ({ tablet: { ...s.tablet, ...patch } })),

      // The tablet and the logo are shared, so resetting a product leaves them alone.
      resetProduct: (id) => set({ [id]: DEFAULT_CONFIG[id] }),

      loadConfig: (config) => set(config),
    }),
    {
      name: "bask-product-lab:config",
      storage: createJSONStorage(() => quotaSafeLocalStorage),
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

/** True when the active product holds tablets (the box always does). */
export function hasTablets(s: LabConfig): boolean {
  return s.activeProduct === "carton" || s.bottle.contents === "tablets";
}
