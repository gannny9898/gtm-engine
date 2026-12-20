// Lets Node run the Deno Edge Function code in tests:
// - maps Deno's "npm:zod@x" specifiers to the installed "zod" package
// - provides Deno.env.get() backed by process.env
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("npm:")) {
      return nextResolve(specifier.slice(4).replace(/@[^/@]+$/, ""), context);
    }
    return nextResolve(specifier, context);
  },
});

globalThis.Deno ??= { env: { get: (key) => process.env[key] } };
