"use client";

import { Download, LoaderCircle } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { Switch } from "@/shared/ui/Switch";
import { cx } from "@/shared/utils/cx";
import type { ExportBackground } from "../scene/export/captureProductImage";
import { downloadBlob } from "../scene/export/captureProductImage";
import { getExporter, subscribeExporter } from "../scene/export/exportBridge";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useTargetView } from "../state/experienceStore";

type BackgroundChoice = "studio" | "transparent" | "white";
type SizeChoice = "2048" | "4096";

const BACKGROUNDS: Record<BackgroundChoice, { label: string; value: ExportBackground }> = {
  studio: { label: "Studio", value: { type: "studio" } },
  transparent: { label: "Transparent", value: { type: "transparent" } },
  white: { label: "White", value: { type: "color", color: "#FFFFFF" } },
};
const SIZES: Record<SizeChoice, string> = { "2048": "2K", "4096": "4K" };

function fileName(view: string, product: string) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
  const slug = product.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || view;
  return `bask-lab-${view}-${slug}-${stamp}.png`;
}

/** "Export" in the view bar: a small popover to save the current product as a PNG. */
export function ExportMenu() {
  const [open, setOpen] = useState(false);
  const [background, setBackground] = useState<BackgroundChoice>("studio");
  const [size, setSize] = useState<SizeChoice>("2048");
  const [shadows, setShadows] = useState(true);
  const [status, setStatus] = useState<{ busy: boolean; message?: string }>({ busy: false });
  const exporter = useSyncExternalStore(subscribeExporter, getExporter, () => null);
  const view = useTargetView();
  const productName = useConfiguratorStore((s) => s[s.activeProduct].text.productName);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Close on Escape and on a press outside the menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const exportImage = async () => {
    if (!exporter) return;
    setStatus({ busy: true });
    try {
      const px = Number(size);
      const { blob, width, height } = await exporter({
        width: px,
        height: px,
        background: BACKGROUNDS[background].value,
        shadows,
      });
      downloadBlob(blob, fileName(view, view === "tablet" ? "tablet" : productName));
      setStatus({ busy: false, message: `Saved ${width} × ${height} PNG` });
    } catch (error) {
      console.error("Export failed", error);
      setStatus({ busy: false, message: "Export failed. Try 2K or close other tabs." });
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label="Export image"
        title="Export image"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={!exporter}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors",
          "text-ink/75 hover:bg-accent-soft hover:text-accent aria-expanded:bg-accent-soft aria-expanded:text-accent",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          "disabled:cursor-not-allowed disabled:opacity-40",
        )}
      >
        <Download aria-hidden className="size-4" strokeWidth={1.75} />
        <span aria-hidden className="hidden sm:inline">
          Export
        </span>
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Export image"
          className="glass-card absolute right-0 bottom-full mb-3 w-[23rem] max-w-[calc(100vw-2rem)] space-y-4 p-4"
        >
          <p className="text-sm font-semibold text-ink">Export image</p>
          <Segmented
            legend="Background"
            value={background}
            options={(Object.keys(BACKGROUNDS) as BackgroundChoice[]).map((v) => ({ value: v, label: BACKGROUNDS[v].label }))}
            onChange={setBackground}
          />
          <Segmented
            legend="Resolution"
            value={size}
            options={(Object.keys(SIZES) as SizeChoice[]).map((v) => ({ value: v, label: `${SIZES[v]} · ${v} px` }))}
            onChange={setSize}
          />
          <Switch label="Floor shadow" checked={shadows} onChange={setShadows} />
          <Button variant="primary" className="w-full" disabled={status.busy || !exporter} onClick={exportImage}>
            {status.busy ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : (
              <Download aria-hidden className="size-4" />
            )}
            {status.busy ? "Exporting…" : "Export PNG"}
          </Button>
          <p role="status" className="min-h-4 text-center text-xs text-muted">
            {status.message}
          </p>
        </div>
      )}
    </div>
  );
}
