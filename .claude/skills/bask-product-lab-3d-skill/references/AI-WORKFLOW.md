# AI Workflow and Prompt Templates

## Agent roles
- **Design agent:** interpret references; propose layout, type, spacing, component map, and states. Do not invent official brand assets or medical copy.
- **3D agent:** build one procedural object at a time; explain geometry/material choices; validate labels, camera, and proportions.
- **Frontend agent:** implement controls, forms, typed state, responsive UI; separate serializable config from Three.js runtime.
- **QA agent:** test desktop/mobile, keyboard/touch, reduced motion, WebGL fallback, switching, console, and performance.

Give each agent bounded tasks and explicit file ownership. Do not let agents edit the same files concurrently. One agent owns integration and final QA.

## Suggested implementation slices
1. Repository inspection and baseline build.
2. Design tokens and responsive static shell.
3. R3F viewer, camera, lights, controls, loading/error states.
4. Procedural bottle silhouette and cap.
5. Curved label and dynamic artwork.
6. Carton geometry and front/side/top panels.
7. Tablet shapes and score-line.
8. Typed configuration and UI binding.
9. Auto-rotate, pause/resume, reset, camera presets.
10. Product transitions, save/share, optional preview export.
11. Performance/accessibility pass.
12. Final demo rehearsal and README.

Each slice must compile and be browser-tested before the next.

## Implementation prompt
```text
Inspect the existing repository before editing. Do not assume package versions or replace existing architecture.

Task: [one bounded feature]

Context: Bask Product Lab is a premium healthcare packaging configurator. Follow the bask-product-lab-3d skill and existing project conventions.

Acceptance criteria:
- [observable result]
- [observable result]
- [observable result]

Constraints:
- Keep configuration serializable and separate from Three.js runtime objects.
- Do not add unnecessary dependencies or overwrite existing work.
- Consider performance, accessibility, responsive behavior, and reduced motion.
- Use fictional demo packaging copy only; do not invent medical claims or regulatory details.

Before coding: list inspected files, concise plan, and assumptions.
After coding: run relevant checks, report exact results, explain visual/performance tradeoffs, and list limitations.
```

## Final review prompt
```text
Review the implementation as a senior frontend and real-time 3D engineer. Do not edit yet.

Inspect and report:
- Product proportions/material realism.
- Bottle label UV/wrapping/seam issues.
- Carton face orientation and text legibility.
- Tablet geometry and score-line quality.
- Orbit/auto-rotate conflicts.
- React renders and per-frame allocations.
- Draw calls, triangles, textures, memory risks.
- Mobile, touch, keyboard, reduced-motion issues.
- WebGL fallback and asset-loading behavior.
- Console warnings/errors and build/type failures.

Prioritize by severity, cite files/components, and propose the smallest reliable fixes. Do not invent performance measurements.
```
