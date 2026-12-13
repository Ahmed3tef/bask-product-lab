# Bask Product Lab — Product and Visual Specification

## Purpose
A portfolio concept configurator showing how a telehealth/pharmacy business might preview branded pharmaceutical packaging. It is not an official Bask product or a validated medical/packaging tool.

## Main journey
1. Choose Bottle or Medicine Carton.
2. Inspect by drag/touch orbit, zoom, or camera preset.
3. Pause/resume auto-rotation.
4. Change appearance and label copy.
5. For carton, customize tablet shape/color/score line and optionally reveal sample tablets.
6. Reset or save/share a serializable configuration.
7. Export a preview only if time and browser support allow.

## Bottle
Geometry: credible compact pharmaceutical bottle; rounded shoulder; neck/rim; seated cap; optional tamper band; curved label; subtle base thickness/contact shadow.

Controls: body color (white/amber/green/blue), finish (matte/glossy/amber-look), cap color/style (smooth/ribbed), label template (minimal/clinical/premium), product name, brand name, accent color, camera presets, orbit/zoom/auto-rotate/reset.

The label should occupy a believable central band and not cover cap, shoulder, or base. Cap should be slightly wider than neck and visibly seated. Dimensions are visual design parameters, not medical standards.

## Medicine carton
Geometry: rectangular folding carton with slight edge softness; distinct front/side/top panels; matte/satin paperboard; aligned print artwork; optional top flap only if cleanly implemented.

Controls: color/finish, compact/standard/large size, brand/product name, label template/accent, tablet shape (round/rounded-square/capsule), tablet color, score line on/off, sample contents show/hide.

## Safe demo copy
Use fictional copy such as:
- Brand: “Northstar Health” (fictional)
- Product: “Daily Balance — Sample”
- Supporting copy: “Concept visualization only”
- Count: “30 tablets” only as a fictional visual detail

Do not invent dose, directions, ingredients, claims, regulatory symbols, or barcode data. Keep labels sparse and legible; detailed information belongs in HTML controls.

## Visual system
Premium studio product photography; warm white or pale cool-gray background; deep charcoal typography; one restrained accent; soft key/fill/rim lighting; controlled contact shadow; large product stage; compact controls. Avoid excessive gradients, floating particles, glass panels, and gratuitous motion.

## Responsive behavior
Desktop: dominant product stage, compact selector, visible configuration panel, nearby viewer controls.
Mobile: sufficiently large stage, stacked/collapsible controls, lower DPR/shadow quality if needed, touch orbit/pinch, page scrolling preserved.
