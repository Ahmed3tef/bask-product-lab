"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Group } from "three";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { Bottle } from "../bottle/Bottle";
import { Carton } from "../carton/Carton";
import type { ViewId } from "../config/product.schema";
import { useExperienceStore, useTargetView } from "../state/experienceStore";
import { TabletShowcase } from "../tablets/TabletShowcase";

/** Seconds for the outgoing object to leave and the incoming one to arrive. */
const OUT_DURATION = 0.26;
const IN_DURATION = 0.5;

const easeIn = (t: number) => t * t * t;
// Ease out with a small overshoot, so the arriving object settles softly.
const easeOutBack = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

function View({ view }: { view: ViewId }) {
  switch (view) {
    case "bottle":
      return <Bottle />;
    case "carton":
      return <Carton />;
    case "tablet":
      return <TabletShowcase />;
  }
}

/** Applies the transition pose: shrink, sink and turn on the way out; the reverse on the way in. */
function pose(group: Group, amount: number) {
  group.scale.setScalar(Math.max(0.001, 1 - 0.45 * amount));
  group.position.y = -0.08 * amount;
  group.rotation.y = 0.6 * amount;
}

/**
 * Swaps what the stage shows (bottle, box, or the tablet on its own) with a
 * short choreographed transition: the current object shrinks, sinks and
 * turns away, then the next one rises into place with a soft settle. Only
 * the shown object is mounted, so a hidden product costs nothing. Shadows
 * wait until the new object has settled (stage.settled).
 */
export function ProductTransition() {
  const target = useTargetView();
  const [shown, setShown] = useState<ViewId>(target);
  const setStage = useExperienceStore((s) => s.setStage);
  const invalidate = useThree((s) => s.invalidate);
  const reducedMotion = useReducedMotion();

  const group = useRef<Group>(null);
  const phase = useRef<"idle" | "out" | "in">("idle");
  const t = useRef(0);

  // Reduced motion: no choreography, the stage simply shows the target.
  const displayed = reducedMotion ? target : shown;

  useEffect(() => {
    if (reducedMotion || (target === shown && phase.current === "idle")) {
      setStage({ view: target, settled: true });
      return;
    }
    if (target === shown) return;
    // Start leaving. Mid-arrival, leave from the current pose instead of snapping:
    // find the "out" time whose eased amount matches where the arrival had got to.
    if (phase.current === "in") {
      const amount = Math.min(1, Math.max(0, 1 - easeOutBack(t.current)));
      t.current = Math.cbrt(amount);
    } else if (phase.current === "idle") {
      t.current = 0;
    }
    phase.current = "out";
    setStage({ view: shown, settled: false });
    invalidate();
  }, [target, shown, reducedMotion, setStage, invalidate]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g || phase.current === "idle" || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    if (phase.current === "out") {
      t.current = Math.min(1, t.current + dt / OUT_DURATION);
      pose(g, easeIn(t.current));
      if (t.current >= 1) {
        phase.current = "in";
        t.current = 0;
        setShown(target);
      }
    } else {
      t.current = Math.min(1, t.current + dt / IN_DURATION);
      pose(g, 1 - easeOutBack(t.current));
      if (t.current >= 1) {
        phase.current = "idle";
        pose(g, 0);
        setStage({ view: target, settled: true });
      }
    }
    invalidate();
  });

  return (
    <group ref={group} name="Stage">
      <View view={displayed} />
    </group>
  );
}
