import { labConfigSchema, type LabConfig } from "./product.schema";

/** Validates unknown input (storage, URL, file) against the schema. Null if invalid. */
export function parseLabConfig(input: unknown): LabConfig | null {
  const result = labConfigSchema.safeParse(input);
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
