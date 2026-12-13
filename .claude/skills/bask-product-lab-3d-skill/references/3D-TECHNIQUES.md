# 3D Techniques Reference

Verify exact APIs against the installed Three.js, R3F, and Drei versions before coding.

## LatheGeometry bottle silhouette
A bottle profile is a series of 2D points (radius, height) revolved around the vertical axis. It produces a better shoulder/body silhouette than a plain cylinder.

```tsx
const profile = [
  new THREE.Vector2(0.00, 0.00),
  new THREE.Vector2(0.62, 0.00),
  new THREE.Vector2(0.68, 0.06),
  new THREE.Vector2(0.70, 0.18),
  new THREE.Vector2(0.70, 1.45),
  new THREE.Vector2(0.67, 1.62),
  new THREE.Vector2(0.48, 1.82),
  new THREE.Vector2(0.32, 1.88),
  new THREE.Vector2(0.30, 2.12),
  new THREE.Vector2(0.00, 2.12),
];
const geometry = new THREE.LatheGeometry(profile, 64);
```

Tune proportions, closure, normals, and smooth shading. Avoid self-intersections.

## Bottle cap and label
Use a cylinder plus a thin lower tamper ring. Create ribbing efficiently (merged geometry or texture rather than many independent meshes). A flat label plane fails for all-angle viewing; use a curved surface or correct UV-mapped cylinder/partial cylinder. Verify seam, stretching, and z-fighting.

## Carton artwork
Use a box mesh with a texture atlas or separate front/side/top surfaces. Verify outward-facing orientation, text rotation, alignment, and tiny surface offsets to avoid z-fighting. Do not let artwork float in front of the carton.

## Tablets
Round: flattened cylinder with softened edge.
Rounded-square: rounded box with subtle bevel.
Capsule: capsule geometry or composed oblong form.
Score line: shallow centered groove/inset, not a thick floating dark stripe.
Use `InstancedMesh` for repeated tablets.

## PBR materials
Paperboard: high roughness, zero metalness.
Matte polymer: medium/high roughness, zero metalness.
Glossy polymer: lower roughness, zero metalness.
White parts: off-white to preserve shape.
Tablets: matte/satin.
Amber: warm tint; use transmission only if stable.
Metalness does not create gloss; tune roughness/clearcoat/specular response.

## Studio lighting
Broad upper-front key, soft fill, subtle rear rim, environment contribution, restrained ground/contact shadow. Limit shadow-casting lights. Preserve detail in white packaging and keep the product readable from all angles.

## CanvasTexture
Use HTML/CSS for form controls. Use CanvasTexture for 3D artwork:
- Draw crisp text/shapes to offscreen canvas.
- Set color space correctly for installed Three.js version.
- Set `needsUpdate` after redraw.
- Redraw only when content changes.
- Use sensible texture size.
- Dispose replaced textures/materials.
- Verify UV mapping and label seam.

## Orbit and animation
Use Drei OrbitControls if available: damping, zoom, rotation, min/max distance, polar limits, and pan disabled unless needed. Pause auto-rotation during active dragging. Animate camera position and target together. Use refs and `useFrame` for continuous motion; avoid React state updates/allocations every frame. Respect reduced motion and avoid multiple animation loops controlling one transform.

## Performance checklist
Cap DPR; tune geometry segments to screen size; reuse geometry/materials; instance repeated tablets; minimize transmission, transparent layers, shadows, lights, and post-processing; lazy-load assets; dispose replaced resources; avoid Canvas remounts; test product switching and memory. Measure draw calls, triangles, textures, frame stability, bundle size, and mobile behavior.
