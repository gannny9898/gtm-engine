import type { IcpTarget } from "../../_shared/schemas.ts";

// A company + contact returned by a data provider, before we score it.
export interface ProspectCandidate {
  externalId: string;
  companyName: string;
  website: string | null;
  industry: string;
  employeeCount: number | null;
  location: string;
  contactName: string;
  jobTitle: string;
  email: string | null;
  linkedinUrl: string | null;
}

// Every data source (demo, Apollo, Clay, ...) implements this interface.
// To add a new provider: create a file in this folder and register it in
// providers/index.ts. The frontend does not need to change.
export interface ProspectProvider {
  name: "demo" | "apollo" | "clay";
  isConfigured(): boolean;
  findCandidates(icp: IcpTarget, limit: number): Promise<ProspectCandidate[]>;
}
