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

/**
 * Upgrades a v5 config (saved before glass cap color, board color and the
 * six font families) to v6, filling the new fields with the v5 look: black
 * glass cap, white board, and the nearest font. Anything else passes through.
 */
function migrate(input: unknown): unknown {
  if (!isObject(input) || input.schemaVersion !== 5) return input;
  const { bottle, carton } = input;
  return {
    ...input,
    schemaVersion: DEFAULT_CONFIG.schemaVersion,
    bottle: isObject(bottle)
      ? { ...bottle, glass: bottle.glass ?? DEFAULT_CONFIG.bottle.glass, text: migrateText(bottle.text) }
      : bottle,
    carton: isObject(carton)
      ? { ...carton, boardColor: carton.boardColor ?? DEFAULT_CONFIG.carton.boardColor, text: migrateText(carton.text) }
      : carton,
  };
}

/** Validates unknown input (storage, URL, file) against the schema, after upgrading older versions. Null if invalid. */
export function parseLabConfig(input: unknown): LabConfig | null {
  const result = labConfigSchema.safeParse(migrate(input));
  return result.success ? result.data : null;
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

export const SHARE_HASH_KEY = "config";

export function readConfigFromHash(hash: string): LabConfig | null {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get(SHARE_HASH_KEY);
  return value ? decodeLabConfig(value) : null;
}
