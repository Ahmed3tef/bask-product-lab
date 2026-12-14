import { describe, expect, test } from "vitest";
import { DEFAULT_CONFIG } from "./defaults";
import { LOGO_LIMITS } from "./logo.schema";
import { labConfigSchema, SCHEMA_VERSION, type LabConfig } from "./product.schema";
import {
  buildShareUrl,
  decodeLabConfig,
  encodeLabConfig,
  parseLabConfig,
  parseLabConfigDetailed,
  readSharedConfig,
  SHARE_HASH_KEY,
  SHARE_HASH_MAX_CHARS,
} from "./serialize";

const clone = <T>(value: T): T => structuredClone(value);
/** A 1×1 PNG, as the app stores logos (base64 data URL). */
const TINY_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function customConfig(): LabConfig {
  const config = clone(DEFAULT_CONFIG);
  config.activeProduct = "carton";
  config.bottle.material = "plastic";
  config.bottle.contents = "tablets";
  config.bottle.glass.capColor = "#24423A";
  config.bottle.text.productName = "ÜNÏCODE ✓ NAME";
  config.carton.boardColor = "#B48C62";
  config.carton.text.typography = "playfair-display";
  config.carton.layout.showDescription = false;
  config.tablet.shape = "oblong";
  config.logo = { dataUrl: TINY_PNG, width: 1, height: 1, name: "logo.png" };
  return config;
}

describe("schema", () => {
  test("the defaults are a valid configuration", () => {
    expect(labConfigSchema.safeParse(DEFAULT_CONFIG).success).toBe(true);
    expect(DEFAULT_CONFIG.schemaVersion).toBe(SCHEMA_VERSION);
  });

  test.each([
    ["a bad color", (c: LabConfig) => void (c.bottle.labelColor = "red")],
    ["an unknown font", (c: LabConfig) => void ((c.bottle.text as { typography: string }).typography = "comic-sans")],
    ["text over its limit", (c: LabConfig) => void (c.carton.text.brandName = "X".repeat(19))],
    ["a tablet too large", (c: LabConfig) => void (c.tablet.dimensions.length = 40)],
    ["a fractional quantity", (c: LabConfig) => void (c.bottle.quantity = 10.5)],
    ["a carton too small", (c: LabConfig) => void (c.carton.dimensions.width = 10)],
    ["an unknown product", (c: LabConfig) => void ((c as { activeProduct: string }).activeProduct = "tablet")],
    ["a missing field", (c: LabConfig) => void delete (c.carton as Partial<LabConfig["carton"]>).finish],
    ["an SVG logo", (c: LabConfig) => void (c.logo = { dataUrl: "data:image/svg+xml;base64,PHN2Zz4=", width: 1, height: 1, name: "x.svg" })],
    ["a remote logo URL", (c: LabConfig) => void (c.logo = { dataUrl: "https://example.com/logo.png", width: 1, height: 1, name: "x" })],
    ["an oversized logo", (c: LabConfig) => void (c.logo = { dataUrl: `data:image/png;base64,${"A".repeat(LOGO_LIMITS.dataUrlChars)}`, width: 1, height: 1, name: "x" })],
    ["a future schema version", (c: LabConfig) => void ((c as { schemaVersion: number }).schemaVersion = SCHEMA_VERSION + 1)],
  ])("rejects %s", (_, mutate) => {
    const config = clone(DEFAULT_CONFIG);
    mutate(config);
    const result = parseLabConfigDetailed(config);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.length).toBeGreaterThan(0);
    expect(parseLabConfig(config)).toBeNull();
  });

  test.each([null, undefined, 42, "config", [], {}])("rejects non-configurations: %o", (input) => {
    expect(parseLabConfig(input)).toBeNull();
  });

  test("errors name the offending field", () => {
    const config = clone(DEFAULT_CONFIG);
    config.carton.boardColor = "white";
    const result = parseLabConfigDetailed(config);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join("\n")).toContain("carton.boardColor");
  });

  test("validation never mutates its input", () => {
    const config = customConfig();
    const before = JSON.stringify(config);
    parseLabConfig(config);
    parseLabConfig({ ...config, schemaVersion: 6 });
    expect(JSON.stringify(config)).toBe(before);
  });
});

describe("older saves", () => {
  /** A v6 save: no logo, no layouts. */
  function v6(): Record<string, unknown> {
    const config = clone(DEFAULT_CONFIG) as unknown as Record<string, Record<string, unknown>>;
    delete config.bottle.layout;
    delete config.carton.layout;
    const legacy = config as unknown as Record<string, unknown>;
    delete legacy.logo;
    legacy.schemaVersion = 6;
    return legacy;
  }

  test("v6 → v7: no logo, default layouts", () => {
    const config = parseLabConfig(v6());
    expect(config?.schemaVersion).toBe(SCHEMA_VERSION);
    expect(config?.logo).toBeNull();
    expect(config?.bottle.layout).toEqual(DEFAULT_CONFIG.bottle.layout);
  });

  test("v5 → v7: black glass cap, white board, nearest fonts", () => {
    const legacy = v6() as Record<string, Record<string, Record<string, unknown>>>;
    (legacy as unknown as Record<string, unknown>).schemaVersion = 5;
    delete legacy.bottle.glass;
    delete legacy.carton.boardColor;
    legacy.bottle.text.typography = "serif";
    legacy.carton.text.typography = "mono";
    const config = parseLabConfig(legacy);
    expect(config?.bottle.glass.capColor).toBe("#1C1D20");
    expect(config?.carton.boardColor).toBe("#F4F4F1");
    expect(config?.bottle.text.typography).toBe("lora");
    expect(config?.carton.text.typography).toBe("space-grotesk");
  });

  test("an older save with bad data is still rejected", () => {
    const legacy = v6() as Record<string, Record<string, unknown>>;
    legacy.bottle.labelColor = "not a color";
    expect(parseLabConfig(legacy)).toBeNull();
  });
});

describe("encoding (share links, JSON)", () => {
  test("round trip keeps every value, including non-ASCII text and the logo", () => {
    const config = customConfig();
    expect(decodeLabConfig(encodeLabConfig(config))).toEqual(config);
    expect(parseLabConfig(JSON.parse(JSON.stringify(config)))).toEqual(config);
  });

  test("encoded form is URL-safe", () => {
    expect(encodeLabConfig(customConfig())).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  test.each(["", "%%%", "not-base64!", "e30", btoa("[1,2,3]"), btoa('{"schemaVersion":7}')])("malformed input decodes to null: %s", (value) => {
    expect(decodeLabConfig(value)).toBeNull();
  });
});

describe("share links", () => {
  const base = "https://lab.example/product-lab";

  test("the link opens the same design, without the logo", () => {
    const config = customConfig();
    const { url, omittedLogo } = buildShareUrl(config, base);
    expect(omittedLogo).toBe(true);
    expect(url.startsWith(`${base}#${SHARE_HASH_KEY}=`)).toBe(true);
    const shared = readSharedConfig(new URL(url).hash);
    expect(shared.status).toBe("ok");
    if (shared.status === "ok") expect(shared.config).toEqual({ ...config, logo: null });
  });

  test("a design without a logo omits nothing, and stays short", () => {
    const { url, omittedLogo } = buildShareUrl(DEFAULT_CONFIG, base);
    expect(omittedLogo).toBe(false);
    expect(url.length).toBeLessThan(6000);
  });

  test("the base URL's own query is kept; any old hash is replaced", () => {
    const { url } = buildShareUrl(DEFAULT_CONFIG, `${base}?ref=1#old`);
    expect(url).toContain("?ref=1#config=");
    expect(url).not.toContain("old");
  });

  test("no link, damaged links and oversized links", () => {
    expect(readSharedConfig("")).toEqual({ status: "none" });
    expect(readSharedConfig("#other=1")).toEqual({ status: "none" });
    expect(readSharedConfig("#config=")).toEqual({ status: "invalid", reason: "malformed" });
    expect(readSharedConfig("#config=garbage")).toEqual({ status: "invalid", reason: "malformed" });
    expect(readSharedConfig(`#config=${"A".repeat(SHARE_HASH_MAX_CHARS + 1)}`)).toEqual({ status: "invalid", reason: "too-long" });
  });

  test("a link with valid encoding but invalid values is rejected", () => {
    const bad = clone(DEFAULT_CONFIG) as unknown as Record<string, unknown>;
    bad.activeProduct = "spaceship";
    const hash = `#config=${btoa(JSON.stringify(bad)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
    expect(readSharedConfig(hash)).toEqual({ status: "invalid", reason: "malformed" });
  });
});
