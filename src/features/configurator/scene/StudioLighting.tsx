"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { VIEWS, viewFrame } from "../config/catalog";
import { STUDIO } from "../config/specs";
import { BakedContactShadows } from "./BakedContactShadows";
import { canLieFlat } from "./orientation";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";

const L = STUDIO.lights;
const E = STUDIO.environment;
const S = STUDIO.shadows;
const AIM: [number, number, number] = [0, 0.5, 0];

/**
 * Counts WebGL context restorations. A lost context loses everything the GPU
 * held. three.js re-uploads geometry, materials and textures from their
 * sources by itself, but baked render targets (the environment cube map and
 * the contact shadows) have no source: they must be rendered again, which
 * keying on this counter does.
 */
function useContextRestores(): number {
  const gl = useThree((s) => s.gl);
  const [restores, setRestores] = useState(0);
  useEffect(() => {
    const canvas = gl.domElement;
    const onRestored = () => setRestores((n) => n + 1);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => canvas.removeEventListener("webglcontextrestored", onRestored);
  }, [gl]);
  return restores;
}

/**
 * Studio reflections, baked once into a 256 px cube map (no HDR download):
 * - the room: light warm-gray walls and a darker floor below the horizon, so
 *   gloss and glass reflect a grounded studio rather than a void;
 * - a large key softbox (upper front-left) that draws the long highlight on
 *   glass and the soft sheen on board and tablets;
 * - a dimmer fill panel (right), two narrow rim strips behind the product
 *   that trace its silhouette, and an overhead box for tops and shoulders.
 */
function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={[E.walls]} />
      <mesh position={[0, -3, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[40, 40]} />
        <meshBasicMaterial color={E.floor} />
      </mesh>
      <Lightformer form="rect" intensity={E.softbox.key} position={[-3, 2.4, 2.4]} scale={[2, 5, 1]} target={AIM} />
      <Lightformer form="rect" intensity={E.softbox.fill} position={[3.3, 1.6, 2]} scale={[1.6, 4, 1]} target={AIM} />
      <Lightformer form="rect" intensity={E.softbox.rim} position={[-2.6, 1.8, -2.8]} scale={[0.5, 4, 1]} target={AIM} />
      <Lightformer form="rect" intensity={E.softbox.rim} position={[2.6, 1.8, -2.8]} scale={[0.5, 4, 1]} target={AIM} />
      <Lightformer form="rect" intensity={E.softbox.top} position={[0, 5, 0.5]} scale={[4, 4, 1]} target={[0, 0, 0]} />
    </Environment>
  );
}

/** Seconds for the shadows to fade out when the product starts moving, and back in once it rests. */
const SHADOW_FADE = 0.25;

/**
 * Two baked contact-shadow layers, like a real tabletop shot: a tight, dark
 * occlusion line where the product touches the floor, and a wide, soft
 * penumbra from the large key. Re-baked only when the silhouette can change,
 * and only once the stage has settled (slide and orientation finished).
 * While the product moves they fade out; after the re-bake they fade back in.
 */
function StudioShadows({ restores }: { restores: number }) {
  const stage = useExperienceStore((s) => s.stage);
  const orientation = useExperienceStore((s) => s.orientation);
  const invalidate = useThree((s) => s.invalidate);
  // Only what changes this view's silhouette triggers a re-bake: tablets
  // inside a bottle or box don't, box sizes are bucketed to 5 mm.
  const shapeKey = useConfiguratorStore((s) => {
    if (stage.view === "bottle") return s.bottle.material;
    if (stage.view === "tablet") {
      const t = s.tablet;
      return `${t.shape}:${t.dimensions.length}:${t.dimensions.width}:${t.dimensions.thickness}`;
    }
    const d = s.carton.dimensions;
    const bucket = (mm: number) => Math.round(mm / 5);
    return `${bucket(d.width)}x${bucket(d.height)}x${bucket(d.depth)}:${s.carton.edgeStyle}`;
  });
  // The bake key only advances once settled, so nothing re-bakes mid-motion
  // (when a second product could be in the shot).
  const settledKey = `${stage.view}:${shapeKey}:${canLieFlat(stage.view) ? orientation : "upright"}:${restores}`;
  const [baked, setBaked] = useState({ key: settledKey, view: stage.view });
  if (stage.settled && baked.key !== settledKey) setBaked({ key: settledKey, view: stage.view });
  const bakeKey = baked.key;
  // Size the shadow area for what was baked, so it doesn't re-bake mid-motion either.
  const frameScale = useConfiguratorStore((s) => viewFrame(s, baked.view).scale);

  const fade = useRef(stage.settled ? 1 : 0);
  useFrame((_, delta) => {
    const goal = stage.settled && bakeKey === settledKey ? 1 : 0;
    if (fade.current === goal) return;
    const step = Math.min(delta, 0.05) / SHADOW_FADE;
    fade.current = goal > fade.current ? Math.min(1, fade.current + step) : Math.max(0, fade.current - step);
    invalidate();
  });

  const { shadow } = VIEWS[baked.view];
  const scale = shadow.scale * frameScale;
  const far = shadow.far * frameScale;

  return (
    <group name="StudioShadows">
      <BakedContactShadows
        bakeKey={bakeKey}
        position={[0, 0.0006, 0]}
        scale={scale}
        far={far * S.contact.farRatio}
        blur={S.contact.blur}
        opacity={S.contact.opacity}
        resolution={512}
        color={S.color}
        fade={fade}
      />
      <BakedContactShadows
        bakeKey={bakeKey}
        position={[S.soft.offset[0] * scale, 0.0003, S.soft.offset[1] * scale]}
        scale={scale * 1.15}
        far={far * S.soft.farRatio}
        blur={shadow.softBlur ?? S.soft.blur}
        opacity={shadow.softOpacity ?? S.soft.opacity}
        resolution={256}
        color={S.color}
        fade={fade}
      />
    </group>
  );
}

/**
 * The photo-studio rig. Direct lights do the shading (key, fill, rim and a
 * warm/cool ambient); the environment provides reflections; contact shadows
 * ground the product. No shadow maps, no post-processing.
 */
export function StudioLighting() {
  const restores = useContextRestores();
  return (
    <>
      <hemisphereLight args={[L.ambient.sky, L.ambient.ground, L.ambient.intensity]} />
      <directionalLight position={[...L.key.position]} intensity={L.key.intensity} color={L.key.color} />
      <directionalLight position={[...L.fill.position]} intensity={L.fill.intensity} color={L.fill.color} />
      <directionalLight position={[...L.rim.position]} intensity={L.rim.intensity} color={L.rim.color} />
      {/* Re-baked after a lost WebGL context is restored (see useContextRestores). */}
      <StudioEnvironment key={restores} />
      <StudioShadows restores={restores} />
    </>
  );
}
