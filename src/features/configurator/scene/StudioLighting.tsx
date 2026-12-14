"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { VIEWS, viewFrame } from "../config/catalog";
import { STUDIO } from "../config/specs";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";

const L = STUDIO.lights;
const E = STUDIO.environment;
const S = STUDIO.shadows;
const AIM: [number, number, number] = [0, 0.5, 0];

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

/**
 * Two baked contact-shadow layers, like a real tabletop shot: a tight, dark
 * occlusion line where the product touches the floor, and a wide, soft
 * penumbra from the large key. Re-baked only when the silhouette can change,
 * and only once a stage transition has settled (no shadow of a half-size object).
 */
function StudioShadows() {
  const stage = useExperienceStore((s) => s.stage);
  const frameScale = useConfiguratorStore((s) => viewFrame(s, stage.view).scale);
  // Box dimensions are bucketed to 5 mm so dragging a slider doesn't re-bake every step.
  const shapeKey = useConfiguratorStore((s) => {
    const d = s.carton.dimensions;
    const t = s.tablet;
    const bucket = (mm: number) => Math.round(mm / 5);
    return [
      s.bottle.material,
      t.shape,
      t.dimensions.length,
      t.dimensions.thickness,
      `${bucket(d.width)}x${bucket(d.height)}x${bucket(d.depth)}`,
    ].join(":");
  });
  if (!stage.settled) return null;
  const shadowKey = `${stage.view}:${shapeKey}`;
  const { shadow } = VIEWS[stage.view];
  const scale = shadow.scale * frameScale;
  const far = shadow.far * frameScale;

  return (
    <group name="StudioShadows">
      <ContactShadows
        key={`contact:${shadowKey}`}
        position={[0, 0.0006, 0]}
        scale={scale}
        far={far * S.contact.farRatio}
        blur={S.contact.blur}
        opacity={S.contact.opacity}
        resolution={512}
        frames={1}
        color={S.color}
      />
      <ContactShadows
        key={`soft:${shadowKey}`}
        position={[S.soft.offset[0] * scale, 0.0003, S.soft.offset[1] * scale]}
        scale={scale * 1.15}
        far={far * S.soft.farRatio}
        blur={shadow.softBlur ?? S.soft.blur}
        opacity={shadow.softOpacity ?? S.soft.opacity}
        resolution={256}
        frames={1}
        color={S.color}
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
  return (
    <>
      <hemisphereLight args={[L.ambient.sky, L.ambient.ground, L.ambient.intensity]} />
      <directionalLight position={[...L.key.position]} intensity={L.key.intensity} color={L.key.color} />
      <directionalLight position={[...L.fill.position]} intensity={L.fill.intensity} color={L.fill.color} />
      <directionalLight position={[...L.rim.position]} intensity={L.rim.intensity} color={L.rim.color} />
      <StudioEnvironment />
      <StudioShadows />
    </>
  );
}
