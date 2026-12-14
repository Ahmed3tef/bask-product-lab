"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { useWebGLSupport } from "@/shared/hooks/useWebGLSupport";
import { cx } from "@/shared/utils/cx";
import { useExperienceStore } from "../state/experienceStore";
import { ProductSummary } from "./ProductSummary";
import { ViewerToolbar } from "./ViewerToolbar";

function StageMessage({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted">
      {children}
    </div>
  );
}

// three.js and R3F load in their own chunk, in the browser only.
const ProductCanvas = dynamic(() => import("../scene/ProductCanvas"), {
  ssr: false,
  loading: () => <StageMessage>Loading 3D preview…</StageMessage>,
});

class CanvasErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("3D preview failed", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Fallback({ reason }: { reason: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6">
      <p className="max-w-sm text-center text-sm text-muted">{reason}</p>
      <ProductSummary className="w-full max-w-sm bg-surface" />
    </div>
  );
}

export function ProductStage({ className }: { className?: string }) {
  const webgl = useWebGLSupport();
  const viewerStatus = useExperienceStore((s) => s.viewerStatus);

  return (
    <section aria-label="3D product preview" className={cx("relative overflow-hidden bg-stage", className)}>
      {webgl === false ? (
        <Fallback reason="Your browser can't show the 3D preview (WebGL is unavailable). Your configuration is below." />
      ) : webgl ? (
        <CanvasErrorBoundary fallback={<Fallback reason="The 3D preview stopped working. Your configuration is safe." />}>
          <ProductCanvas />
        </CanvasErrorBoundary>
      ) : (
        <StageMessage>Loading 3D preview…</StageMessage>
      )}
      {viewerStatus === "context-lost" && (
        <StageMessage>
          <span className="rounded-lg bg-surface px-4 py-2 shadow-sm">3D preview paused, restoring…</span>
        </StageMessage>
      )}
      {webgl && (
        // Desktop: centered in the space left of the customize card (400px + 24px gap), above other cards.
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3 lg:right-[424px] lg:bottom-7">
          <div className="pointer-events-auto">
            <ViewerToolbar />
          </div>
        </div>
      )}
    </section>
  );
}
