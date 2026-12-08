// Clay provider - placeholder for a future integration.
//
// To implement:
// 1. Set the secret:  supabase secrets set CLAY_API_KEY=...
// 2. Send the ICP filters to a Clay table / webhook and read back the
//    enriched companies and contacts.
// 3. Map each result to a ProspectCandidate.
import type { ProspectProvider } from "./types.ts";

export const clayProvider: ProspectProvider = {
  name: "clay",

  isConfigured: () => Boolean(Deno.env.get("CLAY_API_KEY")),

  findCandidates() {
    return Promise.reject(new Error("Clay integration is not implemented yet."));
  },
};
