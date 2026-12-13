# Procedural Three.js Technical Modeling Specification

## Global Conventions & Procedural Three.js Strategy

* **Normalization Convention:** Each product is normalized to its own local coordinate space with **1.0 unit** representing its primary reference dimension (specified per product below) and the base resting flush at `y = 0`.
* **Procedural Modeling Philosophy:** Favor `THREE.LatheGeometry` for axisymmetric vessels/closures, `THREE.ExtrudeGeometry` with bevels (`bevelEnabled`, `bevelSegments`, `curveSegments`) for planar/profiled shapes, `THREE.InstancedMesh` for repeating elements (tablets inside the bottle, vertical cap ribs, embossed Braille dots), and runtime procedural `CanvasTexture`s (albedo, roughness, bump/normal) rather than heavy high-poly displacement meshes where bump/normal maps or vertex displacement suffice.
* **Separation of Facts:** Every product section explicitly separates **Visual Observations** (directly seen in the reference image) from **Assumptions** (industrial/3D engineering choices required to complete the procedural build).

---

## 1. Pharmaceutical Tablet Bottle (`Pharmaceutical Tablet Bottle.jpeg`)

### Visual Observations vs. Assumptions
* **Visual Observations:** A cylindrical/slightly waisted translucent frosted white bottle with a rounded shoulder, short neck, and white ribbed screw cap. White round tablets are visible loosely packed inside the upper and lower translucent zones. A matte off-white wrap-around label covers the middle cylinder with dark slate/charcoal sans-serif text ("PUREVITA / HEALTH", "ADVANCED / MULTI-MINERAL", "DIETARY SUPPLEMENT | 90 TABLETS") and thin vertical/horizontal accent rules. The scene uses a soft neutral light-gray studio floor and backdrop with gentle contact shadow.
* **Assumptions:** Internal neck threads, tamper-evident band internals, and hidden rear label copy are assumed standard procedural approximations. Exact internal tablet count is approximated via `InstancedMesh` clusters visible near the frosted walls rather than simulating full physics packing.

### Specification (1–11)
1. **Geometric Construction:** Build the bottle shell via `THREE.LatheGeometry` from a 2D profile curve (flat base with slight foot bevel, vertical lower wall, smooth shoulder curve, short cylindrical neck, lip rim). Create the wrap-around label as a slightly larger coaxial `CylinderGeometry` segment (open-ended arc, e.g., ~280°–300° or full wrap with seam at rear) offset radially by `+0.002` to prevent z-fighting. Populate internal tablets using `THREE.InstancedMesh` of a flattened round tablet geometry placed inside the translucent interior volume.
2. **Main Dimensions & Proportions (Normalized: Total Height = `1.00`):**
   * Bottle body + cap total height: `1.00` (bottle body ~`0.78`, cap height ~`0.22`).
   * Outer body radius: `~0.28` (diameter `~0.56`), shoulder transition around `y = 0.62–0.74`, neck radius `~0.20`.
   * Cap outer radius: `~0.295` (slight overhang over neck/shoulder joint).
3. **Individual Product Components:** `bottle_shell`, `cap_body`, `cap_ribs_instanced`, `label_mesh`, `interior_tablets_instanced`.
4. **Material Properties:**
   * `bottle_shell`: `MeshPhysicalMaterial` with frosted translucency (`transmission` or low `opacity` with high `roughness` and subtle `ior` ~`1.49`–`1.52`, simulating frosted PP/HDPE).
   * `label_mesh`: `MeshStandardMaterial` (matte paper stock, no clearcoat).
   * `cap_body` & `cap_ribs_instanced`: `MeshStandardMaterial` (molded matte-satin polymer).
   * `interior_tablets_instanced`: `MeshStandardMaterial` (chalky matte white).
5. **Color Palette:**
   * Frosted bottle: cool/neutral translucent off-white (`#E8ECEF`–`#F2F4F6`).
   * Cap: crisp off-white (`#F4F5F6`).
   * Label stock: warm-neutral off-white (`#EFEFED`).
   * Label typography & rules: dark charcoal-slate (`#2B3640` / `#333D47`), with subtle muted gray rule (`#8D9399`).
   * Background/floor: soft light gray (`#D8D8D6`–`#E2E2E0`).
6. **Surface Roughness:**
   * Frosted bottle: `0.42–0.58` (paired with a fine procedural micro-grain roughness/bump `CanvasTexture`).
   * Cap & ribs: `0.38–0.48`.
   * Label paper: `0.78–0.90` (fine paper tooth via canvas bump/roughness map).
   * Tablets: `0.75–0.88`.
7. **Transparency Requirements:** High visual diffusion/frosting rather than clear glass; if using `MeshPhysicalMaterial` `transmission`, keep `thickness` moderate (`~0.15–0.25`) and `roughness` high (`~0.48`) with `ior = 1.49`, or use `transparent: true, opacity: 0.72–0.82` over `interior_tablets_instanced` so tablets appear softly diffused behind the frosted wall.
8. **Label Positioning & Proportions:** Spans roughly `y = 0.16` to `y = 0.60` along the vertical cylinder wall (about `44%` of total assembly height). "PUREVITA / HEALTH" sits in the upper-left label zone; "ADVANCED / MULTI-MINERAL" and "DIETARY SUPPLEMENT | 90 TABLETS" sit in the lower zone above the bottom margin, framed by thin vertical side lines and a horizontal rule above the bottom line.
9. **Cap & Closure Construction:** Cylindrical cap (`y = 0.78` to `1.00`) with a slightly beveled top edge and a subtle lower skirt collar/ring. Generate ~72–96 fine vertical rectangular/beveled ribs around the outer perimeter using `THREE.InstancedMesh` or a procedural radial bump/geometry ring.
10. **Lighting Requirements:** Soft diffused studio key light from upper-front-left, gentle fill light on the right to lift shadow side without harsh specular clipping, and a subtle back/rim light to separate the frosted shoulder and cap from the light-gray backdrop.
11. **Camera Positioning:** Three-quarter front elevation (`~18°–25°` horizontal azimuth, `~8°–12°` elevation), framing the full assembly with ~`15%–20%` margin top and bottom using a standard `35mm–50mm` equivalent FOV (`~35°–45°`).

---

## 2. Tablet Product Showcase (`Tablet Product Showcase.jpeg`)

### Visual Observations vs. Assumptions
* **Visual Observations:** Six white tablets arranged in a `2 rows × 3 columns` grid on a smooth warm-gray surface. Columns from left to right: (1) Round tablets with debossed "10" above "PV", (2) Rounded-square (cushion/pillow-top) tablets, (3) Oblong (capsule-shaped) tablets with debossed "500". Top row shows unscored faces; bottom row shows scored faces: single bisecting score line on round and oblong tablets, and a cross (+) score line on the rounded-square tablet. Each tablet has a nearly vertical cylindrical/extruded side band and a gently convex/domed top face with a soft edge transition.
* **Assumptions:** Back faces (resting on the surface) are assumed flat or slightly beveled for stable grounding (`y = 0`). Debossed characters ("10", "PV", "500") are best produced via a high-resolution procedural bump/normal `CanvasTexture` mapped to the top face UV space rather than complex boolean text meshes, keeping geometry clean and procedural.

### Procedural Tablet Geometry Construction

#### A. Round Geometry
1. Create a circular 2D `THREE.Shape` (`absarc(0, 0, radius, 0, Math.PI * 2)` with high `curveSegments`, e.g., `64`).
2. Extrude with `THREE.ExtrudeGeometry` using a shallow depth (`extrudeDepth = height * 0.65`) and gentle `bevelEnabled: true`, `bevelThickness: height * 0.175`, `bevelSize: radius * 0.04`, `bevelSegments: 6` to form the domed/cushioned rim.
3. Center vertically along `Y` (`geometry.center()`) and translate `y += height * 0.5` so the base rests cleanly on `y = 0`.

#### B. Rounded-Square Geometry
1. Construct a 2D `THREE.Shape` using rounded corner arcs (`moveTo`, `lineTo`, `quadraticCurveTo` or `absarc` at all four corners with corner radius `~0.28–0.32` of half-width, `curveSegments: 32`).
2. Extrude via `THREE.ExtrudeGeometry` with `bevelEnabled: true`, `bevelSegments: 8`, `bevelSize: width * 0.05`, and `bevelThickness: height * 0.22` to produce the soft pillowed top profile seen in column 2.
3. Normalize height and ground at `y = 0`.

#### C. Oblong Geometry
1. Construct a stadium/capsule 2D `THREE.Shape`: two straight parallel top/bottom segments connected by semicircular end-caps (`absarc` with radius `= halfWidth`, straight span length `= totalLength - 2 * halfWidth`, `curveSegments: 48`).
2. Extrude with `THREE.ExtrudeGeometry`, `bevelEnabled: true`, `bevelSegments: 6`, `bevelSize: halfWidth * 0.045`, and `bevelThickness: height * 0.18`.
3. Center and ground at `y = 0`.

#### D. Physical-Looking Score Line
To make score lines read physically rather than as painted lines:
1. **Geometric Groove (Primary for Straight/Cross Scores):** Subtract or cut a narrow V- or U-shaped groove across the top face—or procedurally displace/recess vertices along a line/cross path across the top cap (`y` recessed by `~0.08–0.14` of tablet height, width `~0.04–0.06` of tablet diameter/width) while keeping smooth beveled shoulders along the groove walls.
2. **Procedural Bump/Normal Reinforcements:** Pair the recessed geometry with a procedural bump/normal map (`bumpScale` ~`0.015–0.03`) that adds subtle compression darkening/roughness variation inside the groove and crisp micro-grain along the chamfered edges.
3. **Cross Score:** Combine two perpendicular score grooves intersecting at the center of the rounded-square face (`0°` and `90°` in the XZ plane).

### Specification (1–11)
1. **Geometric Construction:** Three procedural `ExtrudeGeometry` tablet archetypes (`round`, `rounded_square`, `oblong`) instantiated across `2 × 3` positions (`6` instances total), with score grooves applied procedurally on the front/bottom row instances.
2. **Main Dimensions & Proportions (Normalized per Individual Tablet: Max Lateral Span = `1.00`):**
   * **Round:** Diameter `1.00`, total height `~0.36` (side wall `~0.22`, dome/bevel `~0.14`).
   * **Rounded-Square:** Width `1.00`, depth `1.00`, total height `~0.42` (stronger pillow crown).
   * **Oblong:** Length `1.00`, width `~0.50`, total height `~0.25`.
   * **Grid Spacing (Scene level):** Column spacing `~1.45×` tablet span, row spacing `~1.35×` tablet span.
3. **Individual Product Components:** `tablet_round_unscored`, `tablet_round_scored`, `tablet_square_unscored`, `tablet_square_cross_scored`, `tablet_oblong_unscored`, `tablet_oblong_scored`, `ground_plane`.
4. **Material Properties:** `MeshStandardMaterial` (or `MeshPhysicalMaterial` with very subtle `sheen: 0.15, sheenRoughness: 0.85` for chalky tablet powder feel) using procedural `CanvasTexture` maps for fine compressed-powder speckle, debossed lettering ("10", "PV", "500"), and score groove shading.
5. **Color Palette:**
   * Tablets: chalky off-white (`#F2F1EE`–`#F7F6F4`) with subtle warm/cool micro-variation (`#E4E2DD` in debossings/grooves).
   * Ground surface: warm light taupe-gray (`#C8C4BC`–`#CFCBC3`).
6. **Surface Roughness:** Tablet faces `0.78–0.92` (matte compressed tablet); ground surface `0.68–0.82` (matte studio tabletop).
7. **Transparency Requirements:** None (`opaque: true`, `transparent: false` across all tablet and ground meshes).
8. **Label Positioning & Proportions:** No paper label; embossing sits on the top face (`y` top): "10" upper-left / "PV" lower-right of score on round tablets; "500" on the right/end region of oblong tablets; rounded-square tablets are blank/unprinted.
9. **Cap & Closure Construction:** Not applicable (loose solid dosage forms).
10. **Lighting Requirements:** Soft directional studio light from upper-left (`~30°–40°` elevation) casting crisp-yet-soft directional shadows to the lower-right, revealing the 3D relief of the score lines, bevels, and debossed characters, plus low ambient/hemisphere fill (`#D8D6D0` sky / `#B8B4AC` ground).
11. **Camera Positioning:** Elevated three-quarter overview (`~35°–42°` pitch from horizontal, slight yaw `~10°–15°`) framing all six tablets with balanced margins and clear visibility of both top-face relief and side-wall height.

---

## 3. Liquid Pharmaceutical Bottle (`Liquid Pharmaceutical Bottle.jpeg`)

### Visual Observations vs. Assumptions
* **Visual Observations:** A glass bottle with a rounded base, curved shoulder, short neck with a lip/bead, and a black ribbed screw cap. The bottle body is dark amber/brown glass with bright specular highlights and darker amber edges/base; a liquid fill line/meniscus is faintly visible inside the upper shoulder/neck area. A matte off-white wrap-around label covers the central cylindrical section with dark slate sans-serif text ("PUREVITA / HEALTH", "ADVANCED / LIQUID FORMULA", "DIETARY SUPPLEMENT | 250 mL") and thin vertical/horizontal rules.
* **Assumptions:** Internal glass wall thickness, neck threads, and liquid surface geometry are modeled as simplified procedural approximations (`LatheGeometry` inner/outer profiles or single-walled transmissive amber shell + inner liquid volume mesh).

### Specification (1–11)
1. **Geometric Construction:** Construct the bottle via `THREE.LatheGeometry` with a rounded heel, cylindrical mid-section, smooth curved shoulder, narrow neck, and outer lip ring. Place a slightly inset `CylinderGeometry` or `LatheGeometry` liquid volume mesh inside up to the shoulder/neck level. Mount the wrap-around label as a slightly offset (`+0.002` radial) cylindrical band around the mid-section.
2. **Main Dimensions & Proportions (Normalized: Total Height = `1.00`):**
   * Total height (bottle + cap): `1.00` (bottle ~`0.77`, cap ~`0.23`).
   * Body outer radius: `~0.31` (diameter `~0.62`), mid-cylinder span `y = 0.08` to `0.52`, shoulder curve `y = 0.52` to `0.66`, neck radius `~0.20`, cap outer radius `~0.325`.
3. **Individual Product Components:** `amber_glass_bottle`, `liquid_fill_mesh`, `black_cap_body`, `cap_ribs_instanced`, `cap_bottom_ring`, `label_mesh`.
4. **Material Properties:**
   * `amber_glass_bottle`: `MeshPhysicalMaterial` with amber tint (`color` / `attenuationColor`), high `transmission` (`~0.85–0.95`), `ior` `~1.51–1.52`, `thickness` `~0.35–0.5`, low base roughness, and subtle `clearcoat: 0.4, clearcoatRoughness: 0.06` for crisp glass reflections.
   * `liquid_fill_mesh`: `MeshPhysicalMaterial` with deep amber-brown absorption (`attenuationColor`), `transmission: 0.7`, `ior: 1.34`, `roughness: 0.05`.
   * `black_cap_body` & `cap_ribs_instanced`: `MeshStandardMaterial` (dark charcoal/black polymer with subtle sheen/roughness variation).
   * `label_mesh`: `MeshStandardMaterial` (matte off-white paper).
5. **Color Palette:**
   * Amber glass & liquid: rich dark amber-brown (`#3B1D0A`–`#6E3814`, warm golden-amber highlights `#9C5622` where backlit/refracting).
   * Cap & collar: deep charcoal-black (`#1A1B1D`–`#26272A`).
   * Label stock: warm-neutral off-white (`#EFEFED`).
   * Label text & lines: dark slate (`#2B3640`), gray rule (`#8D9399`).
   * Background/floor: soft light gray (`#D8D8D6`–`#E0E0DE`).
6. **Surface Roughness:**
   * Glass bottle: `0.04–0.12` (smooth glossy glass).
   * Liquid surface: `0.03–0.08`.
   * Black cap & ribs: `0.35–0.48` (with a tiny center molding dimple/mark on top as seen in the image).
   * Label stock: `0.78–0.90`.
7. **Transparency Requirements:** True transmissive/refractive amber glass (`transmission` enabled with amber `attenuationColor` and `attenuationDistance` tuned so thick base/edges read near-black/deep brown while thinner/lit zones show warm amber). Avoid making the entire bottle opaque black.
8. **Label Positioning & Proportions:** Spans roughly `y = 0.17` to `y = 0.60` (about `43%` of total height) around the cylindrical body. Layout mirrors the brand system: "PUREVITA / HEALTH" top-left, "ADVANCED / LIQUID FORMULA" and "DIETARY SUPPLEMENT | 250 mL" lower-left above the horizontal rule and vertical side rules.
9. **Cap & Closure Construction:** Black screw cap (`y = 0.77` to `1.00`) featuring fine vertical outer ribs (`InstancedMesh` or procedural radial geometry), a distinct lower stepped skirt/tamper-evident ring (`y = 0.77` to `0.81`), and a flat top disc with a subtle central injection-gate mark.
10. **Lighting Requirements:** Studio softbox lighting with a distinct bright rectangular/soft highlight strip on the upper-left glass shoulder and cap edge, balanced fill so the amber interior remains legible, and a grounded soft shadow on the floor.
11. **Camera Positioning:** Three-quarter front angle (`~15°–22°` yaw, `~8°–12°` elevation) at eye/slightly-above-center height of the bottle, framing the entire assembly with ~`15%–20%` margin.

---

## 4. Medicine Carton (`Medicine Carton.jpeg`)

### Visual Observations vs. Assumptions
* **Visual Observations:** A rectangular folding paperboard carton shown in 3/4 perspective (front face and right side face visible, top panel partially visible). White carton background with:
  * **Top panel:** embossed/debossed Braille dots and a small "PUREVITA / HEALTH" logo.
  * **Front face:** "PUREVITA / HEALTH" logo with geometric cross/plus emblem top-left; two rows of embossed Braille dots; "NEURO-RESTORE" (dark slate bold), "100 mg" (teal-green bold), "pregabalin / Prolonged-release tablets", "Oral use", "30 Tablets / 3 blister packs of 10 tablets", and a bordered "Rx Only" box bottom-left; a two-tone color bar along the bottom edge (dark navy-blue left, teal-green right).
  * **Right side face:** dosage/storage/manufacturer/lot/expiry/GTIN text block in the upper/mid section, and a 2D DataMatrix/QR code + vertical EAN/UPC barcode with digits `8 054123 45678901` at the bottom.
* **Assumptions:** Hidden left, rear, and bottom carton faces and tuck-flap creases are assumed standard rectangular carton faces (`BoxGeometry` or extruded box with subtle edge bevels). Braille dots can be rendered via `THREE.InstancedMesh` of small hemispheres/domes for crisp physical 3D relief alongside a procedural bump map for fine paper grain and ink/emboss depth.

### Specification (1–11)
1. **Geometric Construction:** Construct the carton body from a `THREE.BoxGeometry` (or `ExtrudeGeometry` with very tight `bevelSize` ~`0.003` and `bevelSegments: 2` so carton edges aren't razor-sharp). Map high-resolution procedural `CanvasTexture`s (albedo, roughness, bump) onto each face, and place `THREE.InstancedMesh` dome/hemisphere instances on the front and top faces for physical Braille dot relief.
2. **Main Dimensions & Proportions (Normalized: Carton Height = `1.00`):**
   * Height: `1.00`.
   * Width (front face): `~0.68`.
   * Depth (side face): `~0.42`.
   * Bottom color strip height: `~0.045` of carton height (split roughly `~45%` navy-blue left, `~55%` teal-green right on front face).
3. **Individual Product Components:** `carton_box_mesh`, `braille_dots_instanced` (front & top panels), `ground_plane`.
4. **Material Properties:**
   * `carton_box_mesh`: `MeshStandardMaterial` (coated/uncoated pharmaceutical folding carton paperboard) driven by procedural albedo, roughness, and bump `CanvasTexture`s.
   * `braille_dots_instanced`: `MeshStandardMaterial` matching the white paperboard (`#F2F2F0`) with subtle roughness and bump/normal blending so dots catch raking light.
5. **Color Palette:**
   * Carton paperboard: clean off-white (`#F1F1EF`–`#F5F5F3`).
   * Primary dark typography & emblem/barcode: dark slate/charcoal (`#25303B` / `#1D2227`).
   * Accent teal-green ("100 mg" & bottom-right bar): medium-deep teal/emerald (`#1A936F` / `#1E8E6E`).
   * Accent dark navy-blue (bottom-left bar): deep navy (`#1B365D`).
   * Ground: soft warm-neutral light gray (`#D2CFC8`–`#DCDBD6`).
6. **Surface Roughness:** Carton board `0.72–0.86` (matte/satin-matte paperboard with subtle directional lighting response); Braille dots `0.68–0.82`.
7. **Transparency Requirements:** Fully opaque (`transparent: false`); no transparent or transmissive parts.
8. **Label Positioning & Proportions:** Graphics are printed directly across the carton faces rather than applied as a separate sticker:
   * **Front face:** Logo top-left (`~10%` from top/left), Braille rows centered around `~26%–34%` from top, title/strength/INN/dosage block from `~38%` to `~74%`, "Rx Only" box near `~76%–85%` bottom-left, bottom color bar along the bottom edge.
   * **Right side face:** Upper-to-mid text block (`~12%` to `~62%` from top), 2D matrix code bottom-left (`~68%`–`~92%` down), vertical barcode bottom-right (`~64%`–`~93%` down).
   * **Top face:** Braille dots and small brand mark oriented toward the viewer/front edge.
9. **Cap & Closure Construction:** Folding carton tuck-end closure (no screw cap); represent top/bottom seams subtly via procedural crease lines in the bump/albedo maps rather than extra overhanging geometry.
10. **Lighting Requirements:** Soft studio key light from upper-left/front-left grazing across the front and right faces so the 3D Braille dots cast tiny directional highlights/shadows and the carton casts a soft grounded shadow to the rear-right.
11. **Camera Positioning:** Three-quarter front-right view (`~28°–35°` yaw showing front face wider than right side face, `~14°–20°` elevation) so the front typography, Braille dots, top panel, and right-side dosage/barcode details are all clearly legible with ~`15%–20%` framing margin.