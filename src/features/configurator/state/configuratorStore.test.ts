import { beforeEach, describe, expect, test } from "vitest";
import { DEFAULT_CONFIG } from "../config/defaults";
import { parseLabConfigDetailed, readSharedConfig } from "../config/serialize";
import { selectLabConfig, useConfiguratorStore } from "./configuratorStore";

/*
 * The import paths (Design File, share links, saved sessions) all follow the
 * same rule: validate first, apply only a valid configuration. These tests
 * run that flow against the real store (no browser storage in Node: saving
 * fails quietly, by design).
 */

/** What the Design File import and the share-link restore do with untrusted input. */
function importInto(input: unknown): boolean {
  const result = parseLabConfigDetailed(input);
  if (result.ok) useConfiguratorStore.getState().loadConfig(result.config);
  return result.ok;
}

describe("configuration store", () => {
  beforeEach(() => useConfiguratorStore.getState().loadConfig(structuredClone(DEFAULT_CONFIG)));

  test("malformed imports leave the current design untouched", () => {
    useConfiguratorStore.getState().updateText("bottle", { productName: "MY DESIGN" });
    const before = JSON.stringify(selectLabConfig(useConfiguratorStore.getState()));
    const bad = structuredClone(DEFAULT_CONFIG) as unknown as Record<string, unknown>;
    bad.tablet = { shape: "hexagon" };
    for (const input of [null, "text", {}, bad, { ...DEFAULT_CONFIG, schemaVersion: 99 }]) {
      expect(importInto(input)).toBe(false);
    }
    expect(readSharedConfig("#config=broken").status).toBe("invalid");
    expect(JSON.stringify(selectLabConfig(useConfiguratorStore.getState()))).toBe(before);
  });

  test("a valid import replaces the design", () => {
    const next = structuredClone(DEFAULT_CONFIG);
    next.activeProduct = "carton";
    next.carton.text.productName = "IMPORTED";
    expect(importInto(next)).toBe(true);
    expect(selectLabConfig(useConfiguratorStore.getState())).toEqual(next);
  });

  test("updates change only their own part", () => {
    const store = useConfiguratorStore.getState();
    store.updateBottleGlass({ capColor: "#1A2638" });
    store.updateLogoPlacement("carton", { align: "left" });
    store.updateLayout("bottle", { showBrand: false });
    const s = useConfiguratorStore.getState();
    expect(s.bottle.glass.capColor).toBe("#1A2638");
    expect(s.carton.layout.logo.align).toBe("left");
    expect(s.bottle.layout.logo.align).toBe(DEFAULT_CONFIG.bottle.layout.logo.align);
    expect(s.bottle.layout.showBrand).toBe(false);
    expect(s.carton.layout.showBrand).toBe(true);
  });

  test("resetting a product keeps the shared tablet and logo", () => {
    const store = useConfiguratorStore.getState();
    store.updateTablet({ shape: "oblong" });
    store.setLogo({ dataUrl: "data:image/png;base64,AAAA", width: 1, height: 1, name: "l.png" });
    store.updateText("carton", { productName: "CHANGED" });
    store.resetProduct("carton");
    const s = useConfiguratorStore.getState();
    expect(s.carton).toEqual(DEFAULT_CONFIG.carton);
    expect(s.tablet.shape).toBe("oblong");
    expect(s.logo?.name).toBe("l.png");
  });
});
