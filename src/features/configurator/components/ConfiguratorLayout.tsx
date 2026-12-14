"use client";

import { useEffect } from "react";
import { readConfigFromHash } from "../config/serialize";
import { useConfiguratorStore } from "../state/configuratorStore";
import { AppHeader } from "./AppHeader";
import { ConfigurationPanel } from "./ConfigurationPanel";
import { ProductSelector } from "./ProductSelector";
import { ProductStage } from "./ProductStage";

/** Restores a shared link (#config=…) if present, otherwise the saved session. */
function useRestoreConfig() {
  useEffect(() => {
    const shared = readConfigFromHash(window.location.hash);
    if (shared) {
      useConfiguratorStore.getState().loadConfig(shared);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } else {
      void useConfiguratorStore.persist.rehydrate();
    }
  }, []);
}

/**
 * Desktop: the 3D stage fills the window and the UI floats over it — header
 * along the top, product cards on the left, the customization card on the
 * right, view controls along the bottom.
 * Mobile: header, stage, product cards and customization card stack in order.
 */
export function ConfiguratorLayout() {
  useRestoreConfig();
  return (
    <div className="relative min-h-svh bg-canvas text-ink lg:h-svh lg:overflow-hidden">
      <div className="lg:absolute lg:inset-x-0 lg:top-0 lg:z-20">
        <AppHeader />
      </div>

      <ProductStage className="h-[62svh] min-h-[380px] lg:absolute lg:inset-0 lg:h-auto" />

      <div className="relative z-10 px-4 pt-4 lg:absolute lg:top-24 lg:left-8 lg:w-60 lg:p-0">
        <ProductSelector />
      </div>

      <aside
        aria-label="Customize your product"
        className="glass-card relative z-10 m-4 lg:absolute lg:top-6 lg:right-6 lg:bottom-6 lg:m-0 lg:w-[400px] lg:overflow-y-auto lg:overscroll-contain scrollbar-soft"
      >
        <ConfigurationPanel />
      </aside>
    </div>
  );
}
