"use client";

import { useEffect, useState } from "react";

type Disposable = { dispose: () => void };

/**
 * Creates three.js resources once per mount and disposes them on unmount.
 * Use it for geometries/materials shared by several meshes, and give those
 * meshes `dispose={null}` so R3F doesn't free shared resources itself.
 *
 * Under StrictMode's dev re-run, resources are disposed and then reused:
 * three re-uploads a disposed geometry, material or texture on next use.
 */
export function useDisposable<T extends Record<string, Disposable>>(create: () => T): T {
  const [resources] = useState(create);
  useEffect(
    () => () => {
      for (const resource of Object.values(resources)) resource.dispose();
    },
    [resources],
  );
  return resources;
}
