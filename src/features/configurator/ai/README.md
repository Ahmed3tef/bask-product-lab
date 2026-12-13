# AI configuration (V2, inactive)

AI is reserved for V2 and is **not active in V1**.

- Nothing in the app imports this folder.
- No AI SDKs, API keys, environment variables or network calls exist in V1.
- `AIConfigProvider.ts` holds only the interface and a stub that rejects.

## V2 contract

1. The provider receives a prompt and the current `LabConfig`.
2. It returns a *suggested* config as `unknown`.
3. The app validates the suggestion with `labConfigSchema` (`config/product.schema.ts`)
   and applies it only through `configuratorStore.loadConfig`, after the user confirms.
4. Suggestions never contain medical claims, doses or regulatory marks; copy rules
   are the same as for the demo defaults in `config/defaults.ts`.
