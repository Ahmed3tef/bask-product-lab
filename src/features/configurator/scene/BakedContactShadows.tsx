"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { HorizontalBlurShader, VerticalBlurShader } from "three-stdlib";

type BakedContactShadowsProps = {
  /** Change it to re-bake (the silhouette changed). Re-bakes reuse every GPU resource. */
  bakeKey: string;
  /** Square shadow area, in world units. */
  scale: number;
  /** How far above the floor objects still cast. */
  far: number;
  blur: number;
  opacity: number;
  resolution: number;
  color: string;
  position?: [number, number, number];
  /** Optional 0–1 multiplier on the opacity, read every frame (for fading in and out). */
  fade?: { readonly current: number };
};

type ShadowResources = {
  target: WebGLRenderTarget;
  blurTarget: WebGLRenderTarget;
  depthMaterial: MeshDepthMaterial;
  horizontal: ShaderMaterial;
  vertical: ShaderMaterial;
  display: MeshBasicMaterial;
  camera: OrthographicCamera;
};

// three.js objects are mutated here, outside the component.
function configureShadow(res: ShadowResources, scale: number, far: number, opacity: number) {
  const cam = res.camera;
  cam.left = -scale / 2;
  cam.right = scale / 2;
  cam.top = scale / 2;
  cam.bottom = -scale / 2;
  cam.near = 0;
  cam.far = far;
  cam.updateProjectionMatrix();
  res.display.opacity = opacity;
}

function setOpacity(res: ShadowResources, opacity: number) {
  res.display.opacity = opacity;
}

/** Depth render from below, colorized, then two separable blur passes (drei's "smooth"). */
function bakeShadow(gl: WebGLRenderer, scene: Scene, res: ShadowResources, blurMesh: Mesh, decal: Mesh, blur: number) {
  const { target, blurTarget, depthMaterial, horizontal, vertical, camera } = res;
  const background = scene.background;
  const override = scene.overrideMaterial;
  decal.visible = false;
  scene.background = null;
  scene.overrideMaterial = depthMaterial;
  gl.setRenderTarget(target);
  gl.render(scene, camera);
  scene.overrideMaterial = override;
  scene.background = background;

  const blurPass = (amount: number) => {
    blurMesh.material = horizontal;
    horizontal.uniforms.tDiffuse.value = target.texture;
    horizontal.uniforms.h.value = amount / 256;
    gl.setRenderTarget(blurTarget);
    gl.render(blurMesh, camera);
    blurMesh.material = vertical;
    vertical.uniforms.tDiffuse.value = blurTarget.texture;
    vertical.uniforms.v.value = amount / 256;
    gl.setRenderTarget(target);
    gl.render(blurMesh, camera);
  };
  blurPass(blur);
  blurPass(blur * 0.4);
  gl.setRenderTarget(null);
  decal.visible = true;
}

/**
 * Contact shadow baked into a render target, drawn as a soft floor decal.
 *
 * Same technique and shaders as drei's <ContactShadows> (a depth render
 * from below, colorized, then blurred), but with explicit lifetimes: drei's
 * version allocates its render targets, geometries and materials in a
 * useMemo and never disposes them, so every re-mount or scale change leaks
 * GPU memory. Here render targets and materials live as long as the
 * resolution, the plane as long as its size, a re-bake reuses them all, and
 * everything is disposed on unmount.
 */
export function BakedContactShadows({
  bakeKey,
  scale,
  far,
  blur,
  opacity,
  resolution,
  color,
  position,
  fade,
}: BakedContactShadowsProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<Mesh>(null);
  const needsBake = useRef(true);

  // GPU resources that only depend on the resolution and color.
  const res = useMemo<ShadowResources>(() => {
    const target = new WebGLRenderTarget(resolution, resolution);
    const blurTarget = new WebGLRenderTarget(resolution, resolution);
    target.texture.generateMipmaps = blurTarget.texture.generateMipmaps = false;

    const depthMaterial = new MeshDepthMaterial();
    depthMaterial.depthTest = depthMaterial.depthWrite = false;
    const shadowColor = new Color(color);
    depthMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.ucolor = { value: shadowColor };
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "uniform vec3 ucolor;\nvoid main() {")
        // Colorize, and fade with height so the contact stays darkest.
        .replace("vec4( vec3( 1.0 - fragCoordZ ), opacity );", "vec4( ucolor * fragCoordZ * 2.0, ( 1.0 - fragCoordZ ) * 1.0 );");
    };
    const horizontal = new ShaderMaterial(HorizontalBlurShader);
    const vertical = new ShaderMaterial(VerticalBlurShader);
    horizontal.depthTest = vertical.depthTest = false;
    const display = new MeshBasicMaterial({ transparent: true, map: target.texture, depthWrite: false });
    const camera = new OrthographicCamera();
    return { target, blurTarget, depthMaterial, horizontal, vertical, display, camera };
  }, [resolution, color]);

  // The plane matches the shadow area; rebuilt (and the old one freed) only when it changes size.
  const plane = useMemo(() => {
    const geometry = new PlaneGeometry(scale, scale).rotateX(Math.PI / 2);
    return { geometry, blurMesh: new Mesh(geometry) };
  }, [scale]);

  useEffect(
    () => () => {
      res.target.dispose();
      res.blurTarget.dispose();
      res.depthMaterial.dispose();
      res.horizontal.dispose();
      res.vertical.dispose();
      res.display.dispose();
    },
    [res],
  );
  useEffect(() => () => plane.geometry.dispose(), [plane]);

  // Any change to what's cast or how it's cast schedules one re-bake.
  useEffect(() => {
    configureShadow(res, scale, far, opacity);
    needsBake.current = true;
    invalidate();
  }, [bakeKey, scale, far, blur, opacity, res, plane, invalidate]);

  useFrame(() => {
    if (fade) setOpacity(res, opacity * fade.current);
    const decal = group.current;
    if (!needsBake.current || !decal) return;
    needsBake.current = false;
    bakeShadow(gl, scene, res, plane.blurMesh, decal, blur);
  });

  return (
    <group position={position} rotation-x={Math.PI / 2}>
      <mesh ref={group} geometry={plane.geometry} material={res.display} scale={[1, -1, 1]} rotation-x={-Math.PI / 2} dispose={null} />
      <primitive object={res.camera} />
    </group>
  );
}
