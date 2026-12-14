"use client";

import { ImagePlus, LayoutTemplate, LoaderCircle, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { Accordion } from "@/shared/ui/Accordion";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { Slider } from "@/shared/ui/Slider";
import { Switch } from "@/shared/ui/Switch";
import { LOGO_ALIGN_LABELS, TEXT_ALIGN_LABELS } from "../config/catalog";
import { LOGO_LIMITS, LOGO_SIZE, type LogoAsset } from "../config/logo.schema";
import type { ProductId } from "../config/product.schema";
import { LOGO_ACCEPT, LogoError, processLogo } from "../logo/processLogo";
import { useConfiguratorStore } from "../state/configuratorStore";

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

const percent = (v: number) => `${Math.round(v * 100)}%`;
const mb = (bytes: number) => `${bytes / (1024 * 1024)} MB`;

/** Transparent areas read as a light checkerboard, so white logos stay visible. */
const CHECKER =
  "repeating-conic-gradient(rgb(0 0 0 / 0.06) 0% 25%, transparent 0% 50%) 50% / 14px 14px, white";

function LogoImage({ logo, className }: { logo: LogoAsset; className?: string }) {
  return (
    // A data URL already in memory: next/image adds nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo.dataUrl} alt={`Logo: ${logo.name}`} className={className} />
  );
}

/**
 * Upload → preview → apply. The file is validated and processed first
 * (see processLogo); nothing reaches the product until "Use this logo".
 * The logo is shared by both products.
 */
function LogoUploader() {
  const logo = useConfiguratorStore((s) => s.logo);
  const setLogo = useConfiguratorStore((s) => s.setLogo);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<LogoAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hintId = useId();

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again still fires
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setPending(await processLogo(file));
    } catch (e) {
      setPending(null);
      setError(e instanceof LogoError ? e.message : "That image couldn't be used. Try another file.");
      if (!(e instanceof LogoError)) console.error("Logo processing failed", e);
    } finally {
      setBusy(false);
    }
  };

  const shown = pending ?? logo;

  return (
    <div className="space-y-3">
      <input
        ref={input}
        type="file"
        accept={LOGO_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={onFile}
      />

      {shown ? (
        <div className="flex items-center gap-3 rounded-xl border border-line p-2.5">
          <div className="grid h-14 w-20 shrink-0 place-items-center rounded-lg p-1.5" style={{ background: CHECKER }}>
            <LogoImage logo={shown} className="max-h-full max-w-full object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{shown.name}</p>
            <p className="text-xs text-muted">
              {pending ? "Preview · not applied yet" : `${shown.width} × ${shown.height} px`}
            </p>
          </div>
        </div>
      ) : null}

      {pending ? (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" onClick={() => setPending(null)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setLogo(pending);
              setPending(null);
            }}
          >
            Use this logo
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            aria-describedby={hintId}
            onClick={() => input.current?.click()}
            className={logo ? undefined : "col-span-2"}
          >
            {busy ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : logo ? (
              <Upload aria-hidden className="size-4" />
            ) : (
              <ImagePlus aria-hidden className="size-4" />
            )}
            {busy ? "Checking…" : logo ? "Replace" : "Upload logo"}
          </Button>
          {logo && (
            <Button variant="outline" size="sm" onClick={() => setLogo(null)}>
              <Trash2 aria-hidden className="size-4" />
              Remove
            </Button>
          )}
        </div>
      )}

      {error ? (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : (
        <p id={hintId} className="text-xs text-muted">
          PNG, JPEG or WebP up to {mb(LOGO_LIMITS.uploadBytes)}, or a plain SVG. Used on both products; each places it
          separately.
        </p>
      )}
    </div>
  );
}

/**
 * Logo & layout for one product: the shared logo, where this product
 * prints it, which text blocks print, and text alignment. For the box it
 * applies to the front panel.
 */
export function LayoutSection({ product }: { product: ProductId }) {
  const layout = useConfiguratorStore((s) => s[product].layout);
  const textAlign = useConfiguratorStore((s) => s[product].text.textAlign);
  const hasLogo = useConfiguratorStore((s) => s.logo !== null);
  const updateLayout = useConfiguratorStore((s) => s.updateLayout);
  const updateLogo = useConfiguratorStore((s) => s.updateLogoPlacement);
  const updateText = useConfiguratorStore((s) => s.updateText);
  const { logo } = layout;
  const where = product === "carton" ? "front panel" : "label";

  const hidden = [!layout.showBrand && "brand", !layout.showProductName && "name", !layout.showDescription && "description"]
    .filter(Boolean)
    .join(", ");
  const summary = [
    hasLogo ? (logo.visible ? "Logo shown" : "Logo hidden") : "No logo",
    TEXT_ALIGN_LABELS[textAlign],
    hidden && `hiding ${hidden}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Accordion title={product === "carton" ? "Logo & Front Layout" : "Logo & Layout"} icon={<LayoutTemplate className="size-4" />} summary={summary}>
      <LogoUploader />

      {hasLogo && (
        <div className="space-y-5 border-t border-line pt-4">
          <Switch
            label="Show logo"
            description={`Print the logo on the ${where}.`}
            checked={logo.visible}
            onChange={(visible) => updateLogo(product, { visible })}
          />
          <Slider
            label="Logo size"
            value={logo.size}
            min={LOGO_SIZE.min}
            max={LOGO_SIZE.max}
            step={0.05}
            format={(v) => `${percent(v)} of width`}
            onChange={(size) => updateLogo(product, { size })}
          />
          <Segmented
            legend="Logo alignment"
            value={logo.align}
            options={options(LOGO_ALIGN_LABELS)}
            onChange={(align) => updateLogo(product, { align })}
          />
          <Slider
            label="Logo position"
            value={logo.position}
            min={0}
            max={1}
            step={0.05}
            format={(v) => (v === 0 ? "Top" : v === 1 ? "Bottom" : `${percent(v)} down`)}
            onChange={(position) => updateLogo(product, { position })}
          />
        </div>
      )}

      <div className="space-y-4 border-t border-line pt-4">
        <Switch
          label="Brand text"
          checked={layout.showBrand}
          onChange={(showBrand) => updateLayout(product, { showBrand })}
        />
        <Switch
          label="Product name"
          description={product === "carton" ? "The braille stays either way." : undefined}
          checked={layout.showProductName}
          onChange={(showProductName) => updateLayout(product, { showProductName })}
        />
        <Switch
          label="Description"
          checked={layout.showDescription}
          onChange={(showDescription) => updateLayout(product, { showDescription })}
        />
        <Segmented
          legend="Text alignment"
          value={textAlign}
          options={options(TEXT_ALIGN_LABELS)}
          onChange={(value) => updateText(product, { textAlign: value })}
        />
      </div>
    </Accordion>
  );
}
