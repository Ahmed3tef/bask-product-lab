# Testing

## Commands

```bash
npm test         # Vitest suite, run once
npm run lint     # ESLint
npm run build    # production build, including type checking
```

## Automated tests

180 tests in 9 files, run by Vitest in Node (no browser, no WebGL). Test
files sit next to the code they cover (`*.test.ts`); paths below are
relative to `src/features/configurator/` unless they start with `shared/`.

| Area | File | What it checks |
| --- | --- | --- |
| Configuration | `config/serialize.test.ts` | Schema accepts the defaults and rejects bad colors, fonts, sizes, logos, versions and shapes; v5/v6 saves upgrade; encode/decode round trip (Unicode, logo); share links (logo left out, damaged and oversized links refused) |
| Store | `state/configuratorStore.test.ts` | Malformed imports leave the current design untouched; valid imports replace it; updates and resets touch only their own part |
| Catalogs | `config/catalog.test.ts` | The six fonts match the schema; palettes are valid and distinct; board colors fall back safely; product framing scales with size; printed quantities |
| Layout math | `scene/layoutMath.test.ts` | Logo keeps its aspect ratio and stays inside its area; Lay Flat rests the box on the floor at every angle |
| Tablet packing | `tablets/packTablets.test.ts` | No overlaps (exact and sampled), nothing through the wall, floor or top, valid layers, capacity |
| Geometry | `bottle/bottleGeometry.test.ts`, `carton/cartonGeometry.test.ts`, `tablets/TabletGeometry.test.ts`, `shared/three/geometry.test.ts` | Every builder: finite positions, unit normals, valid indices and groups, bounding box and sphere; dimensions match the specs (radii, heights, label arc, cap and rib band, board thickness, tablet proportions, score grooves) |

### What they verify

Geometry and data correctness: designs are validated, upgraded and encoded
correctly, the stores reject bad input, tablets never overlap or pass
through the bottle, and every geometry builder produces well-formed buffers
at the specified dimensions.

### What they don't verify

Visual rendering quality. Nothing renders in the tests, and there is no
visual regression testing, so shading, materials, label legibility,
transparency, fonts in the 3D artwork, camera framing, transitions, PNG
export and the HTML interface are checked by hand (below). React components
and WebGL context loss are not covered by automated tests.

## Manual visual checks

Run `npm run dev` (or `npm run build` then `npm start`), open
http://localhost:3000, and check at desktop width (≥ 1280 px) and at a phone
width (390 px).

1. **Bottle, all four combinations.** Glass + Liquid, Glass + Tablets,
   Plastic + Liquid, Plastic + Tablets. Orbit all the way around: the cap
   sits on the neck without a gap, the label wraps cleanly with its seam at
   the back, tablets stay inside the wall, the liquid surface is below the
   shoulder.
2. **Materials.** Change the glass cap, plastic body and cap colors, label
   paper and board colors; the 3D product changes at once and the ribs stay
   readable on white and black caps.
3. **Typography.** Pick each of the six fonts on the bottle and the box;
   the 3D text changes to that face (not a fallback) without flicker.
4. **Logo.** Upload a wide, a tall and a square logo; each keeps its shape
   on the bottle and the box front. Replace and remove it.
5. **Box.** Resize to the smallest and largest dimensions with crisp and
   soft edges; open and close it; artwork reflows, flaps and blister packs
   stay inside. Lay it flat; Front / Side / Back show the front panel, a
   three-quarter view and the top end.
6. **Tablets.** Change shape, size and thickness; the bottle and blister
   packs update, and the quantity hint appears when the bottle is full.
7. **Switching.** Switch products repeatedly, with auto-rotate on and off:
   a smooth slide left/right, never a black or half-drawn product.
8. **Share.** Use the link button in the panel header, open the link in a
   private window: the same design appears, with a notice. A damaged link
   shows a notice and the saved design.
9. **Export.** Export a PNG with each background; the product is framed
   and sharp.
10. **Reduced motion.** With the OS setting on, switching and Lay Flat are
    instant and auto-rotate is disabled.
11. **Persistence and design files.** Reload the page: the design is
    restored. Export a design file, change the design, import the file and
    confirm: the exported design returns, logo included.
12. **No WebGL.** In a browser with WebGL unavailable, the stage shows a
    message and a text summary of the design, and the panel still works.
