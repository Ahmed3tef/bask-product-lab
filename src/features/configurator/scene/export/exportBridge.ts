import type { CaptureResult, ProductImageOptions } from "./captureProductImage";

/*
 * The HTML UI lives outside the <Canvas>, the renderer lives inside it. The
 * scene registers an exporter here while it is mounted; the UI calls it.
 * Nothing three.js-specific crosses the boundary: options in, a PNG out.
 */

export type ProductExporter = (options: ProductImageOptions) => Promise<CaptureResult>;

let current: ProductExporter | null = null;
const listeners = new Set<() => void>();

export function registerExporter(exporter: ProductExporter): () => void {
  current = exporter;
  // Dev-only handle for testing exports from the console without downloading.
  if (process.env.NODE_ENV === "development") {
    (window as unknown as { __productLabExport?: ProductExporter }).__productLabExport = exporter;
  }
  listeners.forEach((notify) => notify());
  return () => {
    if (current === exporter) current = null;
    listeners.forEach((notify) => notify());
  };
}

export function getExporter(): ProductExporter | null {
  return current;
}

/** For useSyncExternalStore: re-render when the exporter appears or goes away. */
export function subscribeExporter(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}
