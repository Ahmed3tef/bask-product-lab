# BASK Product Lab

A browser-based 3D configurator for pharmaceutical packaging: a medicine
bottle (amber glass or molded plastic, liquid or tablets) and a folding
medicine box with blister packs. Concept visualization only: the brand
(PureVita Health) and all copy are fictional demo content.

Built with Next.js, React, React Three Fiber / three.js, Zustand and Zod.

## Run

```bash
npm install
npm run dev        # http://localhost:3000 (redirects to /product-lab)
```

## Check

```bash
npm run lint       # ESLint
npm test           # Vitest: pure logic and procedural geometry
npm run build      # production build (includes type checking)
```

What the automated tests can and can't show, and the manual visual checks,
are in [TESTING.md](TESTING.md).

## Where things are

- `src/features/configurator/config` – configuration schemas (Zod), defaults,
  catalogs, serialization (saved sessions, JSON design files, share links).
- `src/features/configurator/bottle`, `carton`, `tablets`, `blister` –
  procedural geometry, materials and artwork.
- `src/features/configurator/scene` – canvas, lighting, camera, transitions.
- `src/features/configurator/components` – the customization panel and toolbar.
