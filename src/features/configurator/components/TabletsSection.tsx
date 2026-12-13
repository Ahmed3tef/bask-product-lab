"use client";

import { Pill } from "lucide-react";
import { useEffect, useRef, type FocusEvent } from "react";
import { Accordion } from "@/shared/ui/Accordion";
import { Segmented } from "@/shared/ui/Segmented";
import { Slider } from "@/shared/ui/Slider";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { Switch } from "@/shared/ui/Switch";
import { SCORE_LINE_LABELS, TABLET_COLORS, TABLET_SHAPE_LABELS } from "../config/catalog";
import { TABLET_LIMITS, type TabletConfig, type TabletShape } from "../config/tablet.schema";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
import { normalizeDimensions, typicalDimensions } from "../tablets/tabletModel";

export interface QuantityControl {
  value: number;
  min: number;
  max: number;
  step: number;
  /** How the number reads, e.g. "30 tablets · 3 packs of 10". */
  format: (value: number) => string;
  onChange: (value: number) => void;
  /** Shown under the slider, e.g. when the container is full. */
  hint?: string;
}

export interface TabletsSectionProps {
  quantity: QuantityControl;
  /** When false the section is shown but can't be opened (e.g. a bottle holding liquid). */
  enabled: boolean;
  disabledReason?: string;
}

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/** Describes a roughness value in words, alongside the number. */
function roughnessLabel(r: number): string {
  const finish = r < 0.5 ? "Glossy coating" : r < 0.75 ? "Satin coating" : "Uncoated, chalky";
  return `${finish} · ${r.toFixed(2)}`;
}

function tabletSummary(t: TabletConfig): string {
  const d = normalizeDimensions(t.shape, t.dimensions);
  const size = t.shape === "round" ? `Ø ${d.length} mm` : `${d.length} × ${d.width} mm`;
  return `${TABLET_SHAPE_LABELS[t.shape]} · ${size}`;
}

/**
 * The one tablets section, identical for the bottle and the box: the shared
 * tablet (shape, size, color, surface, score line), the container's
 * quantity, and "Show tablet", which swaps the stage to the tablet alone.
 * While the section is being edited, the scene brings the tablets into view.
 */
export function TabletsSection({ quantity, enabled, disabledReason }: TabletsSectionProps) {
  const tablet = useConfiguratorStore((s) => s.tablet);
  const onChange = useConfiguratorStore((s) => s.updateTablet);
  const showTablet = useExperienceStore((s) => s.showTablet);
  const setShowTablet = useExperienceStore((s) => s.setShowTablet);
  const setTabletFocus = useExperienceStore((s) => s.setTabletFocus);
  const area = useRef<HTMLDivElement>(null);
  const d = normalizeDimensions(tablet.shape, tablet.dimensions);
  const round = tablet.shape === "round";

  // Focus and pointer presses inside the section bring the tablets into view.
  // Pointer presses matter: Safari doesn't focus buttons, radios or sliders on click.
  useEffect(() => {
    if (!enabled) return;
    const onPointerDown = (event: PointerEvent) =>
      setTabletFocus(Boolean(area.current?.contains(event.target as Node | null)));
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      setTabletFocus(false);
    };
  }, [enabled, setTabletFocus]);

  // Without tablets there's nothing to show on its own.
  useEffect(() => {
    if (!enabled) setShowTablet(false);
  }, [enabled, setShowTablet]);

  const onBlur = (event: FocusEvent) => {
    if (!area.current?.contains(event.relatedTarget as Node | null)) setTabletFocus(false);
  };
  const setShape = (shape: TabletShape) => onChange({ shape, dimensions: typicalDimensions(shape, d.length) });
  const setDims = (patch: Partial<TabletConfig["dimensions"]>) => {
    const next = { ...d, ...patch };
    onChange({ dimensions: normalizeDimensions(tablet.shape, { ...next, width: Math.min(next.width, next.length) }) });
  };
  const mm = (v: number) => `${v} mm`;

  return (
    <Accordion
      title="Tablets"
      icon={<Pill className="size-4" />}
      summary={enabled ? `${tabletSummary(tablet)} · ${quantity.value} tablets` : disabledReason}
      disabled={!enabled}
    >
      <div ref={area} onFocusCapture={() => setTabletFocus(true)} onBlurCapture={onBlur} className="space-y-5">
        <Switch
          label="Show tablet"
          description="See the tablet on its own in the viewer."
          checked={showTablet}
          onChange={setShowTablet}
        />
        <Segmented legend="Shape" value={tablet.shape} options={options(TABLET_SHAPE_LABELS)} onChange={setShape} />
        <SwatchPicker legend="Color" value={tablet.color} swatches={TABLET_COLORS} onChange={(color) => onChange({ color })} />
        <Slider
          label={round ? "Diameter" : "Length"}
          value={d.length}
          min={TABLET_LIMITS.length.min}
          max={TABLET_LIMITS.length.max}
          step={0.5}
          format={mm}
          onChange={(length) => setDims({ length })}
        />
        {!round && (
          <Slider
            label="Width"
            value={d.width}
            min={TABLET_LIMITS.width.min}
            max={Math.max(TABLET_LIMITS.width.min, d.length)}
            step={0.5}
            format={mm}
            onChange={(width) => setDims({ width })}
          />
        )}
        <Slider
          label="Thickness"
          value={d.thickness}
          min={TABLET_LIMITS.thickness.min}
          max={TABLET_LIMITS.thickness.max}
          step={0.5}
          format={mm}
          onChange={(thickness) => setDims({ thickness })}
        />
        <Slider
          label="Surface"
          value={tablet.roughness}
          min={TABLET_LIMITS.roughness.min}
          max={TABLET_LIMITS.roughness.max}
          step={0.05}
          format={roughnessLabel}
          onChange={(roughness) => onChange({ roughness })}
        />
        <Segmented legend="Score line" value={tablet.score} options={options(SCORE_LINE_LABELS)} onChange={(score) => onChange({ score })} />
        <Slider
          label="Quantity"
          value={quantity.value}
          min={quantity.min}
          max={quantity.max}
          step={quantity.step}
          format={quantity.format}
          onChange={quantity.onChange}
          hint={quantity.hint}
        />
      </div>
    </Accordion>
  );
}
