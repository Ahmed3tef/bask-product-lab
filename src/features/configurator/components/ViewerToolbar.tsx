"use client";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { Button } from "@/shared/ui/Button";
import { CAMERA_PRESET_LABELS, type CameraPresetId } from "../config/catalog";
import { useExperienceStore } from "../state/experienceStore";

const PRESETS = Object.keys(CAMERA_PRESET_LABELS) as CameraPresetId[];

export function ViewerToolbar() {
  const autoRotate = useExperienceStore((s) => s.autoRotate);
  const setAutoRotate = useExperienceStore((s) => s.setAutoRotate);
  const requestCamera = useExperienceStore((s) => s.requestCamera);
  const reducedMotion = useReducedMotion();

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-line bg-surface/90 p-1 shadow-sm backdrop-blur-sm">
        <div role="group" aria-label="Camera view" className="flex gap-0.5">
          {PRESETS.map((preset) => (
            <Button key={preset} size="sm" onClick={() => requestCamera(preset)}>
              {CAMERA_PRESET_LABELS[preset]}
            </Button>
          ))}
        </div>
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <Button
          size="sm"
          aria-pressed={autoRotate && !reducedMotion}
          disabled={reducedMotion}
          title={reducedMotion ? "Off because your system asks for reduced motion" : undefined}
          onClick={() => setAutoRotate(!autoRotate)}
        >
          Auto-rotate
        </Button>
        <Button size="sm" onClick={() => requestCamera("threeQuarter")}>
          Reset view
        </Button>
      </div>
    </div>
  );
}
