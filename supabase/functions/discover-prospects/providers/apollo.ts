// Apollo.io provider - placeholder for a future integration.
//
// To implement:
// 1. Set the secret:  supabase secrets set APOLLO_API_KEY=...
// 2. Call Apollo's People Search API with filters built from the ICP
//    (industry -> organization keywords, companySize -> employee ranges,
//    geography -> locations, buyerPersonas -> person titles).
// 3. Map each result to a ProspectCandidate.
import type { ProspectProvider } from "./types.ts";

export const apolloProvider: ProspectProvider = {
  name: "apollo",

  isConfigured: () => Boolean(Deno.env.get("APOLLO_API_KEY")),

  findCandidates() {
    return Promise.reject(new Error("Apollo integration is not implemented yet."));
  },
};
