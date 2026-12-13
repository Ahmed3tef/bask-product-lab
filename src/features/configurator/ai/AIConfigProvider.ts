/**
 * V2 placeholder. INACTIVE IN V1: nothing imports this file, there are no
 * AI dependencies, keys or network calls. See ./README.md.
 */
import type { LabConfig } from "../config/product.schema";

export type AIConfigSuggestion = {
  /** Proposed configuration. Must pass `labConfigSchema` before use. */
  config: unknown;
  rationale: string;
};

export interface AIConfigProvider {
  suggest(prompt: string, current: LabConfig): Promise<AIConfigSuggestion>;
}

export const aiConfigProvider: AIConfigProvider = {
  suggest() {
    return Promise.reject(new Error("AI configuration is not available in V1."));
  },
};
