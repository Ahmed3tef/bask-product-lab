import { DEFAULT_CONFIG } from "./defaults";
import { labConfigSchema, type LabConfig } from "./product.schema";

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** v5 font choices, mapped to the closest v6 family. */
const V5_TYPOGRAPHY: Record<string, string> = { sans: "inter", serif: "lora", mono: "space-grotesk" };

function migrateText(text: unknown): unknown {
  if (!isObject(text) || typeof text.typography !== "string") return text;
  return { ...text, typography: V5_TYPOGRAPHY[text.typography] ?? text.typography };
}

/** v5 → v6: glass cap color, board color, six fonts. Fills in the v5 look: black cap, white board, nearest font. */
function v5to6(c: Json): Json {
  const { bottle, carton } = c;
  return {
    ...c,
    schemaVersion: 6,
    bottle: isObject(bottle)
      ? { ...bottle, glass: bottle.glass ?? DEFAULT_CONFIG.bottle.glass, text: migrateText(bottle.text) }
      : bottle,
    carton: isObject(carton)
      ? { ...carton, boardColor: carton.boardColor ?? DEFAULT_CONFIG.carton.boardColor, text: migrateText(carton.text) }
      : carton,
  };
}

/** v6 → v7: no logo yet, and the default layouts (which print exactly what v6 printed). */
function v6to7(c: Json): Json {
  const { bottle, carton } = c;
  return {
    ...c,
    schemaVersion: 7,
    logo: c.logo ?? null,
    bottle: isObject(bottle) ? { ...bottle, layout: bottle.layout ?? DEFAULT_CONFIG.bottle.layout } : bottle,
    carton: isObject(carton) ? { ...carton, layout: carton.layout ?? DEFAULT_CONFIG.carton.layout } : carton,
  };
}

/** One step per older version; each fills only the fields its version added. */
const UPGRADES: Record<number, (c: Json) => Json> = { 5: v5to6, 6: v6to7 };

/** Upgrades older saved, shared or exported configs step by step. Anything else passes through to validation. */
function migrate(input: unknown): unknown {
  let config = input;
  while (isObject(config) && typeof config.schemaVersion === "number" && UPGRADES[config.schemaVersion]) {
    config = UPGRADES[config.schemaVersion](config);
  }
  return config;
}

export type ParseResult = { ok: true; config: LabConfig } | { ok: false; errors: string[] };

/** Like parseLabConfig, but says what is wrong (for imported files). */
export function parseLabConfigDetailed(input: unknown): ParseResult {
  const result = labConfigSchema.safeParse(migrate(input));
  if (result.success) return { ok: true, config: result.data };
  return {
    ok: false,
    errors: result.error.issues.map((issue) => `${issue.path.join(".") || "file"}: ${issue.message}`),
  };
}

/** Validates unknown input (storage, URL, file) against the schema, after upgrading older versions. Null if invalid. */
export function parseLabConfig(input: unknown): LabConfig | null {
  const result = parseLabConfigDetailed(input);
  return result.ok ? result.config : null;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Compact, URL-safe form for share links (`#config=…`). */
export function encodeLabConfig(config: LabConfig): string {
  return toBase64Url(JSON.stringify(config));
}

export function decodeLabConfig(encoded: string): LabConfig | null {
  try {
    return parseLabConfig(JSON.parse(fromBase64Url(encoded)));
  } catch {
    return null;
  }
}

/*
 * Share links carry the whole configuration in the URL fragment (#config=…),
 * which browsers never send to a server: no backend, nothing stored.
 * A design without a logo is ~3–4 KB of URL. The logo (up to 512 KB) is
 * left out: links that long break in chat apps and mail clients. The sender
 * is told, and Design File (JSON) export carries the logo instead.
 */
export const SHARE_HASH_KEY = "config";

/** Longest #config value accepted when opening a link (a logo-free design is ~4K). */
export const SHARE_HASH_MAX_CHARS = 32 * 1024;

export type ShareLink = {
  url: string;
  /** True when the design has a logo that the link leaves out. */
  omittedLogo: boolean;
};

/** A link to `base` (origin + path) that opens this design. */
export function buildShareUrl(config: LabConfig, base: string): ShareLink {
  const shared: LabConfig = { ...config, logo: null };
  const url = new URL(base);
  url.hash = `${SHARE_HASH_KEY}=${encodeLabConfig(shared)}`;
  return { url: url.toString(), omittedLogo: config.logo !== null };
}

export type SharedConfig =
  | { status: "none" }
  | { status: "invalid"; reason: "too-long" | "malformed" }
  | { status: "ok"; config: LabConfig };

/** Reads a share link's fragment: no link, a valid design, or why it can't be used. */
export function readSharedConfig(hash: string): SharedConfig {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get(SHARE_HASH_KEY);
  if (value === null) return { status: "none" };
  if (value.length > SHARE_HASH_MAX_CHARS) return { status: "invalid", reason: "too-long" };
  const config = decodeLabConfig(value);
  return config ? { status: "ok", config } : { status: "invalid", reason: "malformed" };
}
