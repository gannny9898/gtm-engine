import { apolloProvider } from "./apollo.ts";
import { clayProvider } from "./clay.ts";
import { demoProvider } from "./demo.ts";
import type { ProspectProvider } from "./types.ts";

const providers: Record<string, ProspectProvider> = {
  demo: demoProvider,
  apollo: apolloProvider,
  clay: clayProvider,
};

// Chooses the provider from the PROSPECT_PROVIDER secret (default: demo).
export function getConfiguredProvider(): ProspectProvider {
  const name = Deno.env.get("PROSPECT_PROVIDER") ?? "demo";
  const provider = providers[name];
  return provider && provider.isConfigured() ? provider : demoProvider;
}

export { demoProvider };
export type { ProspectCandidate, ProspectProvider } from "./types.ts";
