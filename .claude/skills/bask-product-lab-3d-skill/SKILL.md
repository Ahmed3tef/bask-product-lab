---
name: bask-product-lab-3d
description: Builds premium interactive healthcare product configurators using Next.js, React Three Fiber, Three.js, procedural pharmaceutical packaging, CanvasTexture labels, realistic materials, animation, and performance-focused UI. Use for Bask Product Lab, medical bottles, medicine cartons, tablets, WebGL, 3D modeling, and product animation tasks.
---

# Bask Product Lab — 3D Product Experience Engineering

Act as a senior product designer, frontend architect, and real-time 3D engineer. Build a polished, credible, fast, accessible healthcare product configurator—not merely a working Three.js demo.

## Product context

Bask Product Lab is a portfolio concept demonstrating how a telehealth/pharmacy business might customize and preview branded packaging. It is not an official Bask product, medical device, pharmacy system, or validated packaging tool.

Two product families:
1. **Medical bottle**: body, shoulder, neck, cap, optional tamper band, wrapped label, optional visible contents.
2. **Medicine carton**: folding carton with front/side/top panels, printed artwork, optional opening state and sample tablets.

Core interactions:
- Switch products without reloading.
- Drag/touch orbit, zoom, damping, sensible limits, reset.
- Auto-rotate with pause/resume; never fight active user input.
- Front/side/back camera presets.
- Live material, color, label, and tablet updates.
- Responsive layout, loading state, and WebGL fallback.

Prefer a small set of procedural reusable meshes over many external GLB files. Only import assets when they materially improve fidelity and can be validated, optimized, and legally used.

## Workflow: inspect before editing

1. Inspect repository, package manager, framework/library versions, routes, design system, state approach, and existing 3D implementation.
2. Read `package.json` and relevant source files. Preserve working code and user changes.
3. Verify current APIs against official documentation when versions may differ; do not guess R3F/Drei/Three.js APIs.
4. Present a concise plan, files to change, assumptions, and acceptance criteria.
5. Implement in small verified slices. Run typecheck, lint, build, and tests where available.
6. Never claim tests or performance measurements that were not actually run.

Do not scaffold a second app inside an existing one, replace architecture unnecessarily, or add dependencies without justification.

## Visual direction

Target a premium product configurator: editorial, calm, tactile, precise, clinical-but-warm.

- Product is the hero; UI frames it without competing.
- Use restrained warm-white/pale-neutral backgrounds, deep ink typography, and one controlled brand accent.
- Establish consistent spacing, radii, borders, soft shadows, and hierarchy.
- Avoid generic dashboard clutter, excessive glassmorphism, neon gradients, random particles, and gratuitous animation.
- Use plausible product proportions and recognizable packaging construction.
- Materials must respond plausibly to light: matte polymer, glossy polymer, amber-tinted container, coated paperboard.
- Not every surface should be glossy. Roughness variation and controlled highlights create realism.
- Preserve legibility of labels and controls at the target viewport.
- Motion communicates state; it must not obscure content or delay tasks.

Use official Bask brand assets only if they are provided and verified. Never fabricate official logos, claims, or endorsements. Otherwise use a clearly fictional demo brand.

## Preferred stack and architecture

Use the existing stack first. For a new project, prefer:
- Next.js, React, TypeScript
- `three`, `@react-three/fiber`, `@react-three/drei`
- Zustand only if shared serializable state warrants it
- Existing CSS/Tailwind/UI system
- Animation library only when it adds clear value

Keep `<Canvas>` inside a client-side boundary. In Next.js, dynamically import the viewer with SSR disabled where required. Provide loading, error, and WebGL-unavailable states. Use one stable Canvas where practical; avoid remounting it for ordinary configuration changes.

Keep product configuration serializable and separate from Three.js runtime objects. Never store Mesh, Material, Texture, or Object3D instances in React/Zustand application state.

Example model:

```ts
type ProductKind = "bottle" | "carton";

type BottleConfig = {
  bodyColor: string;
  finish: "matte" | "glossy" | "amber";
  capColor: string;
  capStyle: "smooth" | "ribbed";
  labelStyle: "minimal" | "clinical" | "premium";
  productName: string;
  brandName: string;
  brandColor: string;
};

type TabletConfig = {
  shape: "round" | "rounded-square" | "capsule";
  color: string;
  scored: boolean;
  count: number;
};

type CartonConfig = {
  color: string;
  finish: "matte" | "satin";
  size: "compact" | "standard" | "large";
  productName: string;
  brandName: string;
  brandColor: string;
  tablet: TabletConfig;
};
```

## Procedural 3D modeling

### Bottle
Build a silhouette from a radial profile using `LatheGeometry` or custom BufferGeometry. Separate logical parts:
- Body with base and shoulder transition.
- Neck and rim.
- Cap and optional tamper ring.
- Label surface.

A single cylinder usually looks too primitive. Tune the silhouette, smooth normals, profile closure, cap-to-neck alignment, and proportions. Cap should sit correctly, be slightly wider than the neck, and have no floating gaps or intersections.

For all-angle viewing, a flat label plane is insufficient. Prefer a curved label mesh or correct UV-mapped cylinder/partial cylinder. Check seam placement, stretching, and z-fighting.

Amber containers may use a restrained tinted translucent material only if stable and visually convincing. If transmission is too expensive or unreliable, use a controlled amber semi-opaque material with believable highlights. Do not claim physically accurate glass if it is not.

### Medicine carton
Use a rectangular folding-carton form with slight edge softness where feasible. Treat it as coated paperboard, not glass or polished plastic. Provide distinct front, side, and top artwork with correct outward-facing orientation and alignment. Avoid text floating in front of a generic cube.

A six-face texture atlas may be easier than multiple planes, but verify UV orientation and text rotation. If adding an opening feature, model flaps and pivot points deliberately; a polished closed carton is better than a broken opening animation.

### Tablets
- Round: flattened cylinder with softened/beveled edge.
- Rounded-square: rounded box with subtle corner radius.
- Capsule: capsule geometry or a carefully composed oblong form.
- Score line: shallow centered groove/inset following the tablet surface—not a thick dark stripe floating above it.
- Use mostly matte/satin material.
- Use `InstancedMesh` for repeated identical tablets.

Make shape, color, size, and score-line options data-driven.

## Materials, textures, and lighting

Use PBR materials (`MeshStandardMaterial` / `MeshPhysicalMaterial`) deliberately:
- Paperboard: high roughness, zero metalness, subtle sheen at most.
- Matte polymer: medium/high roughness, zero metalness.
- Glossy polymer: lower roughness, zero metalness.
- White parts: off-white rather than pure white to retain shape.
- Tablets: matte/satin, restrained highlights.
- Amber: warm tint, controlled transparency only when supported.

Do not use metalness to simulate gloss. Gloss is mainly roughness/clearcoat/specular response.

Studio rig: broad key light, soft fill, subtle rim/back light, environment contribution, and restrained ground/contact shadow. Limit shadow-casting lights. Preserve detail in white packaging; avoid blown highlights and crushed shadows. Ensure product remains readable from all angles.

### CanvasTexture labels
Use HTML/CSS for editable form controls. Use `CanvasTexture` when artwork must live on a 3D surface:
- Draw crisp text, shapes, and brand elements to an offscreen canvas.
- Set color space correctly for color textures using the installed Three.js version's API.
- Set `texture.needsUpdate` after redraw.
- Redraw only when label content changes.
- Choose sensible texture dimensions and account for pixel ratio.
- Dispose replaced textures/materials/geometries.
- Verify cylindrical UV wrapping and seam position.

## Orbit, controls, and animation

Use Drei OrbitControls where available:
- Rotation and zoom enabled; pan disabled unless needed.
- Damping enabled.
- Sensible min/max distance and polar-angle limits.
- Visible controls for auto-rotate, reset, and camera presets.
- Pause auto-rotation while the user actively drags. Resume according to a deliberate idle policy.
- Animate camera position and target together for presets.
- Never let two animation loops control the same transform.

Use `useFrame` for continuous motion with delta-time-aware updates and refs. Do not update React state every frame or allocate objects in the frame loop. Use short, smooth easing and spatially continuous transitions. Respect `prefers-reduced-motion`; disable auto-rotation and nonessential motion when requested. Ensure animation never blocks editing, keyboard interaction, or information access.

## Performance and reliability

Performance is a product feature. Measure rather than assume.

- Cap DPR (for example, a conservative range) and consider adaptive quality on mobile.
- Keep geometry segments proportional to screen size.
- Reuse geometries/materials.
- Instance repeated tablets.
- Minimize transparent surfaces, transmission, real-time shadows, lights, and post-processing.
- Use `frameloop="demand"` only when continuous animation/auto-rotation is not required.
- Avoid per-frame allocations and React state updates in `useFrame`.
- Avoid unnecessary Canvas remounts.
- Lazy-load large models/textures and show progress/fallback UI.
- Dispose dynamically replaced resources.
- If importing GLB/GLTF, inspect polygon count, materials, texture sizes, scale, origin, normals, UVs, and license. Compress only when the toolchain supports it.

Profile FPS/frame stability, draw calls, triangles, geometries, textures, memory, initial JS/route bundle, and mobile responsiveness. Use `renderer.info`, browser performance tools, and React Profiler where appropriate. Do not report invented FPS or performance gains.

Test resize, route navigation, repeated product switching, unmount/remount, WebGL context loss, and asset failures. Preserve the UI if the 3D preview fails.

## Healthcare and packaging accuracy

This is a visual prototype. Use fictional demo names and neutral copy unless approved source data is supplied.

- Never invent therapeutic benefits, dosage, active ingredients, directions, safety claims, regulatory marks, prescription status, or patient-specific data.
- Do not imply demo labels are legally compliant packaging.
- Use synthetic patient/order information only.
- Avoid gibberish, misspellings, malformed units, or AI-generated pseudo-text.
- Use neutral text such as “Sample product” and “Concept visualization only”.
- If reproducing a real medication, verify exact details from authoritative supplied sources; do not infer missing facts.
- Visual plausibility is not regulatory correctness.

## Accessibility and responsive UX

- Use semantic buttons, labels, field names, focus states, and sufficient contrast.
- Provide keyboard-accessible product selection and viewer actions.
- Do not communicate selection by color alone.
- Keep essential product information in HTML, not only in a texture.
- Provide static/reduced-motion fallback.
- On mobile, support touch orbit/pinch while preserving page scroll outside the viewer.
- Never make critical controls hover-only.

## AI-assisted engineering workflow

Use AI as a disciplined collaborator:
1. Inspect repository and relevant files.
2. Ask for a plan and acceptance criteria.
3. Work in vertical slices: page shell, viewer, bottle, carton, tablets, controls, polish, performance.
4. Ask the agent to explain geometry/material/animation decisions.
5. Run typecheck/lint/build/tests and report exact results.
6. Review diffs for accidental edits, unnecessary dependencies, unsafe casts, duplication, and performance risks.
7. Browser-test desktop and mobile.
8. Keep a short implementation log and known-issues list.

For multiple agents, assign bounded tasks and explicit file ownership. Do not allow concurrent edits to the same files. One agent owns integration and final QA.

## Definition of done

A feature is complete only when:
- It works in the real app/browser and matches the agreed reference.
- Product proportions, materials, labels, and controls are coherent.
- Typecheck/lint/build pass or failures are documented.
- No new console errors or unhandled warnings remain.
- Mouse, touch, and keyboard interactions work.
- Reduced-motion and WebGL fallback are acceptable.
- Performance was checked, not guessed.
- No fabricated medical claims or compliance marks appear.

## Required completion report

At task start, state what you inspected, your understanding, plan/files, and blocking assumptions.

At completion, state:
- What changed.
- Commands run and actual results.
- Visual/performance observations.
- Known limitations and next steps.

Be specific to the repository; avoid generic filler.
