"use client";

import { useEffect, useRef, type FocusEvent } from "react";
import { Segmented } from "@/shared/ui/Segmented";
import { Slider } from "@/shared/ui/Slider";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { SCORE_LINE_LABELS, TABLET_COLORS, TABLET_SHAPE_LABELS } from "../config/catalog";
import { TABLET_LIMITS, type TabletConfig, type TabletShape } from "../config/tablet.schema";
import { useExperienceStore } from "../state/experienceStore";
import { normalizeDimensions, typicalDimensions } from "../tablets/tabletModel";

export interface QuantityControl {
  value: number;
  min: number;
  max: number;
  step: number;
  /** How the number reads, e.g. "30 tablets · 3 packs". */
  format: (value: number) => string;
  onChange: (value: number) => void;
  /** Shown under the slider, e.g. when the container is full. */
  hint?: string;
}

export interface TabletsSectionProps {
  title: string;
  tablet: TabletConfig;
  onChange: (patch: Partial<TabletConfig>) => void;
  /** Present for containers (bottle, carton); absent for the tablet configurator. */
  quantity?: QuantityControl;
  /** Bring the tablets into view in the 3D scene while this section is being edited. */
  focusTablets?: boolean;
  note?: string;
}

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/** Describes a roughness value in words, alongside the number. */
function roughnessLabel(r: number): string {
  const finish = r < 0.5 ? "Glossy coating" : r < 0.75 ? "Satin coating" : "Uncoated, chalky";
  return `${finish} · ${r.toFixed(2)}`;
}

/**
 * The single tablets form, used for the tablet bottle, the carton and the
 * tablet configurator: shape, size (length / width / thickness), color,
 * surface roughness, score line and, for containers, quantity.
 */
export function TabletsSection({ title, tablet, onChange, quantity, focusTablets = false, note }: TabletsSectionProps) {
  const setTabletFocus = useExperienceStore((s) => s.setTabletFocus);
  const section = useRef<HTMLElement>(null);
  const d = normalizeDimensions(tablet.shape, tablet.dimensions);
  const round = tablet.shape === "round";

  // Pointer presses decide too: Safari doesn't focus buttons, radios or
  // sliders on click, so focus events alone would miss mouse users there.
  useEffect(() => {
    if (!focusTablets) return;
    const onPointerDown = (event: PointerEvent) =>
      setTabletFocus(Boolean(section.current?.contains(event.target as Node | null)));
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      setTabletFocus(false);
    };
  }, [focusTablets, setTabletFocus]);

  const onFocus = () => focusTablets && setTabletFocus(true);
  const onBlur = (event: FocusEvent) => {
    if (focusTablets && !section.current?.contains(event.relatedTarget as Node | null)) setTabletFocus(false);
  };

  const setShape = (shape: TabletShape) => onChange({ shape, dimensions: typicalDimensions(shape, d.length) });
  const setDims = (patch: Partial<TabletConfig["dimensions"]>) => {
    const next = { ...d, ...patch };
    onChange({ dimensions: normalizeDimensions(tablet.shape, { ...next, width: Math.min(next.width, next.length) }) });
  };
  const mm = (v: number) => `${v} mm`;

  return (
    <section
      ref={section}
      onFocusCapture={onFocus}
      onBlurCapture={onBlur}
      className="space-y-4 border-t border-line py-5 first:border-t-0 first:pt-0"
    >
      <h3 className="text-xs font-semibold tracking-[0.12em] text-ink uppercase">{title}</h3>
      {note && <p className="-mt-2 text-xs text-muted">{note}</p>}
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
      {quantity && (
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
      )}
    </section>
  );
}
