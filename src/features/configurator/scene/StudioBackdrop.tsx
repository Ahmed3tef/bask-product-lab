"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { BackSide, Color, ShaderMaterial, SphereGeometry, Vector2 } from "three";
import { useDisposable } from "@/shared/three/useDisposable";
import { STUDIO } from "../config/specs";

/*
 * Seamless studio sweep: a large inward-facing dome whose color depends on
 * the view direction (overhead → horizon band → floor), so the floor flows
 * into the wall with no visible edge from any orbit angle. A gentle
 * screen-space vignette keeps the product the brightest thing in frame.
 *
 * Unlit and untouched by tone mapping, so it matches the CSS stage color
 * exactly and costs one cheap full-screen pass. It sits far outside the
 * contact-shadow camera's range and isn't part of the environment map.
 */

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uFloor;
  uniform float uVignette;
  uniform vec2 uResolution;
  varying vec3 vDirection;

  void main() {
    float y = normalize(vDirection).y;
    vec3 color = y > 0.0
      ? mix(uHorizon, uTop, smoothstep(0.0, 0.55, y))
      : mix(uHorizon, uFloor, smoothstep(0.0, 0.2, -y));
    vec2 uv = gl_FragCoord.xy / uResolution - 0.5;
    uv.x *= uResolution.x / uResolution.y;
    color *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(uv));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const RADIUS = 20;

function setResolution(material: ShaderMaterial, width: number, height: number) {
  (material.uniforms.uResolution.value as Vector2).set(width, height);
}

export function StudioBackdrop() {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const invalidate = useThree((s) => s.invalidate);

  const { geometry, material } = useDisposable(() => ({
    geometry: new SphereGeometry(RADIUS, 48, 24),
    material: new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new Color(STUDIO.backdrop.top) },
        uHorizon: { value: new Color(STUDIO.backdrop.horizon) },
        uFloor: { value: new Color(STUDIO.backdrop.floor) },
        uVignette: { value: STUDIO.backdrop.vignette },
        uResolution: { value: new Vector2(1, 1) },
      },
    }),
  }));

  useEffect(() => {
    const buffer = gl.getDrawingBufferSize(new Vector2());
    setResolution(material, buffer.x, buffer.y);
    invalidate();
  }, [gl, size, dpr, material, invalidate]);

  return (
    <mesh
      name="StudioBackdrop"
      geometry={geometry}
      material={material}
      renderOrder={-1}
      frustumCulled={false}
      dispose={null}
    />
  );
}
