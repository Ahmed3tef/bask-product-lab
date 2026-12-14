# BASK Product Lab

BASK Product Lab is a premium, browser-based 3D pharmaceutical packaging
configurator built with Next.js, React Three Fiber and Three.js.

You design two products, a **medicine bottle** and a **medicine carton**, and
every change updates the 3D product as you make it. Both products are
generated procedurally in code from measured dimensions; the app loads no 3D
model files.

> Concept visualization only. The brand on the packaging (PureVita Health)
> and all printed copy are fictional demo content, with no real substances,
> doses or regulatory marks.

## Live demo

**[bask-product-lab.vercel.app/product-lab](https://bask-product-lab.vercel.app/product-lab)**

Nothing to install and no account needed. The 3D view needs a browser with
WebGL; without it, the page shows a text summary of the design instead.

![The configurator: an amber glass bottle in the 3D viewer, with the product selector on the left, the viewer toolbar below and the customization panel on the right](docs/screenshots/glass-bottle.png)

## Contents

- [Features](#features)
- [Engineering highlights](#engineering-highlights)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Local development](#local-development)
- [Testing](#testing)
- [Limitations](#limitations)

## Features

### Medicine bottle

- **Material:** amber glass (six cap colors) or plastic, frosted or opaque,
  with its own body and cap colors.
- **Contents:** liquid with a fill line, or loose tablets. Material and
  contents are set independently, so all four combinations work.
- **Label:** paper color and a wrap-around label printed from your text.

![Frosted plastic bottle with the plastic material options in the panel](docs/screenshots/plastic-bottle.png)

### Medicine carton

- **Dimensions:** width 40–140 mm, height 60–180 mm, depth 15–90 mm. The
  artwork re-lays itself for each size instead of stretching.
- **Construction:** crisp or soft vertical edges, a hinged lid with tuck and
  dust flaps, and embossed braille dots spelling the product name.
- **Board:** eight board colors, a matte, satin or gloss finish, and silver
  or white blister foil.
- **Open box** to see the blister packs inside.

![Medicine carton with the board color and finish options in the panel](docs/screenshots/medicine-box.png)

### Tablets

Tablets are part of both products, not a product of their own. One tablet
design appears in the bottle, in the carton's blister packs and in an
optional close-up.

- Round, rounded-square or oblong; length, width and thickness in mm.
- Color, surface finish, and a single or cross score line.
- Quantity per bottle or packs per carton. When the requested number doesn't
  fit the bottle, it shows as many as fit without overlapping and says so.

While you edit tablets on the carton, it opens and lifts a blister pack into
view.

![Tablet Design section open, with the carton opened and a blister pack lifted out](docs/screenshots/tablet-design-blister-packs.png)

### Label, typography and logo

- **Copy:** brand, subline, product name, highlight and description. Quantity
  lines are generated from the contents, so the print always matches them.
- **Fonts:** Inter, Manrope, DM Sans, Lora, Playfair Display and Space
  Grotesk; main and secondary text colors; left or centered text; and the
  brand, product name and description can each be shown or hidden.
- **Logo:** PNG, JPEG or WebP up to 2 MB, or a self-contained SVG up to
  512 KB. It is previewed before it is applied, keeps its aspect ratio, and
  is placed separately on the bottle label and the carton front (size,
  alignment, position).

| Logo on the bottle label | Label and typography controls |
| --- | --- |
| ![Bottle with an uploaded demo logo printed on its label, next to the logo controls](docs/screenshots/logo-on-label.png) | ![Customization panel with the Label and Typography sections expanded](docs/screenshots/customization-panel.png) |

The logo in the screenshot is a demo mark uploaded through the app.

### Viewing

- Orbit and zoom (drag, scroll, pinch) with damping and distance limits.
  Panning is off.
- Front, Side and Back views, Reset, and auto-rotate that pauses while you
  interact.
- **Lay Flat** (carton only): the box tips onto its back, front panel up,
  staying on the floor throughout the turn.
- Switching products slides the current one out to the left as the next one
  comes in from the right.
- With the operating system's reduced-motion setting on, switches and
  orientation changes are instant and auto-rotate is off.

![Medicine carton laid flat on its back with the front panel facing up](docs/screenshots/box-lay-flat.png)

### Saving, sharing and export

- **Local persistence:** the design is saved in localStorage and restored on
  the next visit. Saves from earlier schema versions are upgraded on load.
- **Design file:** export the full design, logo included, as JSON, and import
  it again. Imports are validated and replace the current design only after
  you confirm.
- **Share link:** copies a URL that opens the same design. The design is
  encoded in the URL fragment, so no server stores it. The logo is left out
  of links, and the app says so.
- **PNG export:** a square 2K (2048 px) or 4K (4096 px) image of the current
  view, clamped to the GPU's maximum render size. The background can be the
  studio backdrop, transparent or white, and the floor shadow can be on or
  off. Only the 3D canvas is captured, never the interface.

| Export menu | A 2K transparent export (scaled down) |
| --- | --- |
| ![Export menu with resolution, background and floor shadow options](docs/screenshots/export-menu.png) | ![Transparent PNG of the bottle exported from the app at 2048 px, shown scaled down](docs/screenshots/export-output-transparent.png) |

## Engineering highlights

### Procedural geometry

- **Bottles.** The body, shoulder, neck and inner wall are 2D profiles
  revolved with `LatheGeometry`; the inner wall gives the glass real
  thickness. The cap shell is revolved too, and its knurled grip band is a
  custom `BufferGeometry` with a set rib count and depth. Both bottles use the
  same builders with different data from `config/specs.ts`.
- **Cartons.** Walls, plates and flaps are custom `BufferGeometry` with real
  board thickness and three material groups: printed face, inner board and
  cut edge. They are rebuilt only when dimensions or edge style change. The
  lid and flaps open from one progress value, so closing simply plays it in
  reverse.
- **Tablets.** Built from an outline (circle, rounded rectangle or stadium)
  stacked into bevel and dome rings, with an optional score groove. Geometry
  is made at unit length and cached by shape and proportions, so the bottle,
  the blister packs and the close-up share it.

Because dimensions are real parameters, a 140 × 60 mm carton or a 14 mm
oblong tablet is simply built that way, and every builder can be tested
without a browser. The tradeoff is that detail a modeling tool makes easy has
to be written by hand.

### Dimension-aware tablet packing

A deterministic packer fills the bottle's inner profile layer by layer. Each
tablet's outline is modeled exactly, as a convex core (point, segment or
rectangle) plus a radius, and each layer uses a lattice or a ring of tablets
along the wall, whichever fits more, before filling the gaps. Results are
cached by tablet and bottle, so changing only the quantity doesn't re-pack.
When the bottle is full, the panel says how many tablets it holds.

### Artwork, labels and logo

- Label and carton artwork is drawn on 2D canvases and used as
  `CanvasTexture`s. The label canvas has the label's physical aspect ratio,
  so text isn't distorted around the bottle.
- Textures are repainted only when their content or font changes. Fonts come
  from `next/font` and are loaded with `document.fonts.load` before any
  canvas draws with them.
- An uploaded logo's real format is checked from its first bytes. SVGs are
  only ever rasterized, never inserted into the page. Every logo is scaled to
  at most 768 px and re-encoded once, and that copy is what localStorage,
  the design file and the 3D artwork use.

### Scene architecture

- **One canvas.** A single React Three Fiber `<Canvas>` is loaded client-side
  with `next/dynamic` and mounted once. Switching products changes the
  scene's contents, never the renderer.
- **Transitions.** `ProductTransition` owns the stage transforms from a single
  `useFrame`. Both products stay mounted until the slide ends, and the
  incoming product's shaders are compiled and textures uploaded while it is
  still off-screen. Lay Flat's tip-over is computed from the box outline, so
  it never dips below the floor.
- **Camera.** `CameraController` is the camera's only owner. Presets move
  position and target together, re-framing follows the stage during a
  switch while keeping your viewing direction, and any drag cancels both.
- **Studio.** A shader backdrop, three directional lights and a hemisphere
  light, an environment map baked once, and contact shadows baked when the
  product's silhouette changes rather than every frame.

### State

Zustand holds two separate stores:

- `configuratorStore`: *what the product is*. A plain, serializable
  `LabConfig` validated with Zod, persisted to localStorage, exported as JSON
  and encoded into share links. No three.js objects are stored in it.
- `experienceStore`: *how you are looking at it*. Camera requests,
  auto-rotate, Lay Flat, box open, transition state. Not persisted.

### Rendering and resources

- **Demand rendering:** `frameloop="demand"` draws frames only while something
  moves or changes.
- **Adaptive resolution:** `DemandDprMonitor` keeps the pixel ratio between 1
  and 2. It measures only runs of back-to-back frames, so idle time isn't
  mistaken for slow frames.
- **Instancing:** `InstancedMesh` for the tablets in the bottle, and for the
  blister cards, cavities, tablets and braille dots. Blister packs aren't
  drawn while the carton is closed.
- **Reuse:** shared geometries and materials, and color and finish changes
  applied to existing materials rather than new ones.
- **Cleanup:** geometries, materials, textures, render targets, decoded logos
  and instance buffers are released when replaced or unmounted.
- **Failure handling:** without WebGL the stage shows a message and a text
  summary of the design instead of the canvas, and an error boundary does
  the same if the 3D view crashes. After a lost WebGL context is restored,
  the environment map and shadows are baked again.

No frame-rate figures are claimed; these are the techniques in the code.

## Architecture

```
src/
├── app/                      # routes: "/" redirects to /product-lab
├── shared/
│   ├── three/                # lathe and profile helpers, CanvasTexture and disposal hooks
│   ├── ui/                   # panel controls: accordion, slider, swatches, switch…
│   ├── hooks/                # reduced motion, WebGL support
│   └── utils/                # class names, file download
└── features/configurator/
    ├── config/               # Zod schemas, defaults, catalogs, specs, serialization
    ├── state/                # configuratorStore (the design), experienceStore (the view)
    ├── bottle/               # bottle geometry, materials, label artwork, contents
    ├── carton/               # carton geometry, panels, artwork, flaps, braille
    ├── animations/           # carton opening as a function of one progress value
    ├── tablets/              # tablet geometry, materials, packing, close-up
    ├── blister/              # blister pack layout and meshes
    ├── logo/                 # logo checks, processing and placement
    ├── scene/                # canvas, lighting, shadows, camera, transitions, PNG export
    ├── components/           # page layout, customization panel, toolbar, share, design file
    └── ai/                   # inactive interface stub; nothing imports it
```

| Module | Responsibility |
| --- | --- |
| `config/` | The single source of truth for what a design can be: Zod schemas, defaults, palettes and fonts, physical specs, JSON and share-link encoding, upgrades of older saves |
| `state/` | The two Zustand stores; saved and imported designs are validated before they are applied |
| `bottle/`, `carton/`, `tablets/`, `blister/` | Geometry builders and the React Three Fiber components that render each part |
| `scene/` | The canvas and everything that isn't a product: lights, backdrop, shadows, camera, transitions, adaptive resolution, export |
| `components/` | The HTML interface around the canvas |

## Technology stack

Versions as installed from `package-lock.json`.

| Technology | Version | Used for |
| --- | --- | --- |
| [Next.js](https://nextjs.org) | 16.5.1 | App Router, `next/font`, production build |
| [React](https://react.dev) | 19.3.1 | UI |
| [TypeScript](https://www.typescriptlang.org) | 5.9.3 | Types throughout |
| [Three.js](https://threejs.org) | 0.187 | Geometry, materials, rendering |
| [React Three Fiber](https://r3f.docs.pmnd.rs) | 9.8.2 | Scene as React components, frame loop |
| [Drei](https://drei.docs.pmnd.rs) | 10.7.9 | Orbit controls, environment and light formers |
| [Zustand](https://zustand.docs.pmnd.rs) | 5.1.0 | Design store (persisted) and view store |
| [Zod](https://zod.dev) | 4.6.7 | Validation of saves, imports and share links |
| [Tailwind CSS](https://tailwindcss.com) | 4.3.3 | Styling |
| [Lucide](https://lucide.dev) | 1.91.0 | Icons |
| [Vitest](https://vitest.dev) | 5.1.2 | Unit and geometry tests (dev only) |

## Local development

This is optional: to try the app, use the [live demo](#live-demo).

**Requirements:** Node.js 22.12 or newer (Next.js 16 needs 20.9+, Vitest 5
needs 22.12+) and npm. No environment variables, API keys or external
services are needed.

```bash
git clone https://github.com/Ahmed3tef/bask-product-lab.git
cd bask-product-lab
npm install
npm run dev
```

Open http://localhost:3000; it redirects to `/product-lab`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build, including type checking |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Run the Vitest suite once |

## Testing

`npm test` runs 180 tests in 9 files with Vitest, in Node, without a browser
or WebGL. They cover the configuration schema, upgrades and share links, the
stores, the catalogs, layout math, tablet packing (no overlaps, nothing
through the walls) and every geometry builder (well-formed buffers and the
specified dimensions).

The tests prove that data and geometry are correct. They don't prove that
anything *looks* right: there is no visual regression testing, so shading,
materials, label legibility and framing are checked by hand.
[TESTING.md](TESTING.md) lists what each test file covers and the manual
visual checks.

## Limitations

- Two product types with a fixed construction each; the bottle's shape is
  not adjustable.
- Loose tablets lie in layers with a small tilt rather than as a simulated
  heap, and the reported capacity is a safe number, not the densest packing.
- The logo sits over the label artwork rather than flowing around the text,
  and on the carton it appears only on the front panel.
- Share links leave out the logo, and opening one replaces the saved design
  in that browser.
- PNG export is square only, and exporting in the middle of a product switch
  captures both products.
- The interface is in English only.
