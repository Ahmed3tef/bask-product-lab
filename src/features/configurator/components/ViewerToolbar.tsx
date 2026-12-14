"use client";

import { Box, FlipHorizontal2, RefreshCw, RotateCcw, Square, type LucideIcon } from "lucide-react";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { cx } from "@/shared/utils/cx";
import { CAMERA_PRESET_LABELS, type CameraPresetId } from "../config/catalog";
import { useExperienceStore } from "../state/experienceStore";
import { ExportMenu } from "./ExportMenu";

/** Each view gets an icon that says what it does: a flat face, a cube at three-quarters, a flip. */
const PRESET_ICONS: Record<CameraPresetId, LucideIcon> = {
  front: Square,
  side: Box,
  back: FlipHorizontal2,
};
const PRESETS: CameraPresetId[] = ["front", "side", "back"];

function ToolButton({
  icon: Icon,
  children,
  pressed,
  disabled,
  title,
  onClick,
}: {
  icon: LucideIcon;
  children: string;
  pressed?: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      // One accessible name; the visible text is hidden on narrow screens, the icon stays.
      aria-label={children}
      aria-pressed={pressed}
      disabled={disabled}
      title={title ?? children}
      onClick={onClick}
      className={cx(
        "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors",
        "text-ink/75 hover:bg-accent-soft hover:text-accent",
        "aria-pressed:text-accent",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:opacity-40",
      )}
    >
      <Icon aria-hidden className="size-4" strokeWidth={1.75} />
      <span aria-hidden className="hidden sm:inline">
        {children}
      </span>
    </button>
  );
}

/** View controls: auto-rotate, reset, and the three camera views. */
export function ViewerToolbar() {
  const autoRotate = useExperienceStore((s) => s.autoRotate);
  const setAutoRotate = useExperienceStore((s) => s.setAutoRotate);
  const requestCamera = useExperienceStore((s) => s.requestCamera);
  const reducedMotion = useReducedMotion();

  return (
    <div role="toolbar" aria-label="View" className="glass-card flex items-center gap-0.5 rounded-full! p-1.5">
      <ToolButton
        icon={RefreshCw}
        pressed={autoRotate && !reducedMotion}
        disabled={reducedMotion}
        title={reducedMotion ? "Off because your system asks for reduced motion" : undefined}
        onClick={() => setAutoRotate(!autoRotate)}
      >
        Auto Rotate
      </ToolButton>
      <ToolButton icon={RotateCcw} onClick={() => requestCamera("side")}>
        Reset
      </ToolButton>
      <span aria-hidden className="mx-1 h-5 w-px bg-line" />
      {PRESETS.map((preset) => (
        <ToolButton key={preset} icon={PRESET_ICONS[preset]} onClick={() => requestCamera(preset)}>
          {CAMERA_PRESET_LABELS[preset]}
        </ToolButton>
      ))}
      <span aria-hidden className="mx-1 h-5 w-px bg-line" />
      <ExportMenu />
    </div>
  );
}
