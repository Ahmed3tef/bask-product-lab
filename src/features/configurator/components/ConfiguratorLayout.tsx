"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { readSharedConfig } from "../config/serialize";
import { useConfiguratorStore } from "../state/configuratorStore";
import { AppHeader } from "./AppHeader";
import { ConfigurationPanel } from "./ConfigurationPanel";
import { ProductSelector } from "./ProductSelector";
import { ProductStage } from "./ProductStage";

const SHARE_NOTICES = {
  ok: "Opened a shared design. It replaces your saved design in this browser.",
  "too-long": "This share link is too long to open. Your saved design is shown instead.",
  malformed: "This share link is damaged or out of date. Your saved design is shown instead.",
} as const;

/**
 * Restores a shared link (#config=…) if present and valid, otherwise the
 * saved session. The decoded design is validated against the schema before
 * it is applied; a bad link never touches the current design. Returns a
 * one-time notice for the visitor (null when there was no link).
 */
function useRestoreConfig(): [string | null, () => void] {
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const shared = readSharedConfig(window.location.hash);
    if (shared.status === "ok") useConfiguratorStore.getState().loadConfig(shared.config);
    else void useConfiguratorStore.persist.rehydrate();
    if (shared.status !== "none") {
      // The link has been read: drop it from the address bar so a reload shows the saved design.
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      // Shown once, after mount (the link is only readable in the browser).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice(SHARE_NOTICES[shared.status === "ok" ? "ok" : shared.reason]);
    }
  }, []);
  const dismiss = useCallback(() => setNotice(null), []);
  return [notice, dismiss];
}

/** A dismissible note over the stage (share-link outcome). */
function Notice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [onDismiss]);
  return (
    <div role="status" className="glass-card fixed top-20 left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 px-4 py-2.5 text-sm text-ink lg:top-6">
      <span>{message}</span>
      <button type="button" aria-label="Dismiss" onClick={onDismiss} className="rounded-full p-1 text-muted hover:text-ink">
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}

/**
 * Desktop: the 3D stage fills the window and the UI floats over it — header
 * along the top, product cards on the left, the customization card on the
 * right, view controls along the bottom.
 * Mobile: header, stage, product cards and customization card stack in order.
 */
export function ConfiguratorLayout() {
  const [notice, dismissNotice] = useRestoreConfig();
  return (
    <div className="relative min-h-svh bg-canvas text-ink lg:h-svh lg:overflow-hidden">
      {notice && <Notice message={notice} onDismiss={dismissNotice} />}
      {/* Passes clicks through: it spans the full width, over the top of the customize card. */}
      <div className="pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:z-20">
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
