"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

/** A frame further apart than this ends a run: the canvas was idle, not slow. */
const GAP = 0.1;
/** Consecutive frames per measurement window. */
const WINDOW = 30;
/** Average frame time above this (< ~45 fps) counts as a slow window. */
const SLOW = 1 / 45;
/** Average frame time below this (≥ ~57 fps) counts as a fast window. */
const FAST = 1 / 57;
/** Windows in a row needed before switching. */
const STRIKES = 2;
/** After this many switches the current resolution is kept for the session. */
const MAX_SWITCHES = 3;

type DemandDprMonitorProps = {
  onDecline: () => void;
  onIncline: () => void;
};

/**
 * Adaptive resolution for an on-demand canvas.
 *
 * drei's <PerformanceMonitor> divides the frames in a time window by its
 * length, so with frameloop="demand" every idle pause reads as a few fps:
 * measured on a fast desktop GPU, it dropped a 2× screen to 1× within the
 * first seconds and kept flipping. Here only runs of back-to-back frames
 * (auto-rotate, drags, transitions) are measured; a gap resets the run.
 * Two slow windows in a row lower the resolution, two fast ones restore it,
 * and after a few switches the choice sticks to avoid flip-flopping.
 */
export function DemandDprMonitor({ onDecline, onIncline }: DemandDprMonitorProps) {
  const run = useRef({ frames: 0, time: 0, slow: 0, fast: 0, switches: 0, reduced: false });

  useFrame((_, delta) => {
    const r = run.current;
    if (r.switches >= MAX_SWITCHES) return;
    if (delta > GAP) {
      r.frames = 0;
      r.time = 0;
      return;
    }
    r.frames++;
    r.time += delta;
    if (r.frames < WINDOW) return;

    const average = r.time / r.frames;
    r.frames = 0;
    r.time = 0;
    r.slow = average > SLOW ? r.slow + 1 : 0;
    r.fast = average < FAST ? r.fast + 1 : 0;

    if (!r.reduced && r.slow >= STRIKES) {
      r.reduced = true;
      r.switches++;
      r.slow = 0;
      onDecline();
    } else if (r.reduced && r.fast >= STRIKES) {
      r.reduced = false;
      r.switches++;
      r.fast = 0;
      onIncline();
    }
  });

  return null;
}
