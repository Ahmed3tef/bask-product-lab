"use client";

import { useEffect } from "react";
import { readConfigFromHash } from "../config/serialize";
import { useConfiguratorStore } from "../state/configuratorStore";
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

export function ConfiguratorLayout() {
  useRestoreConfig();
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink lg:h-svh lg:overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 lg:px-8">
        <h1 className="text-sm font-semibold tracking-[0.18em] uppercase">
          Bask <span className="font-normal text-muted">Product Lab</span>
        </h1>
        <ProductSelector />
      </header>
      <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_400px]">
        <ProductStage className="h-[62svh] min-h-[360px] lg:h-auto" />
        <aside
          aria-label="Configuration"
          className="border-line bg-surface lg:overflow-y-auto lg:border-l"
        >
          <ConfigurationPanel />
        </aside>
      </main>
    </div>
  );
}
