// The ICP shape returned by generate-icps.
// The frontend mirrors this in src/types/icp.ts and validates it with
// src/lib/schemas.ts. It has no imports, so every module that
// imports it can also run in the Node test harness (tests/icp/).

// Where a fact came from. The business-form fields are the only sources
// that count as evidence; "analysis" is the AI business analysis;
// "inference" is the model's own reasoning; "user" means the user edited it.
export const INPUT_FIELDS = [
  "problem",
  "solution",
  "industries",
  "existingCustomers",
  "competitors",
  "targetGeography",
  "businessModel",
  "averageDealSize",
  "businessType",
  "website",
] as const;
export type InputField = (typeof INPUT_FIELDS)[number];
export type EvidenceSource = InputField | "analysis" | "inference" | "user";

// stated            = an industry or category the user entered
// existing_customer = resembles customers the user listed
// adjacent          = a different industry with the same problem
export type SegmentOrigin = "stated" | "existing_customer" | "adjacent";

export type PersonaRole =
  | "economic_buyer"
  | "champion"
  | "user"
  | "influencer"
  | "gatekeeper"
  | "unknown";

export interface Persona {
  title: string;
  role: PersonaRole;
}

export interface PainPoint {
  text: string;
  priority: "primary" | "secondary";
  // stated = the user described this problem; inferred = model hypothesis
  basis: "stated" | "inferred" | "user";
  urgency: "high" | "medium" | "low" | "unknown";
}

export interface BuyingSignal {
  text: string;
  // potential = something to look for; verified = backed by user input.
  // Nothing at this stage is verified against external data.
  type: "potential" | "verified" | "user";
  source: EvidenceSource;
}

export interface EvidenceItem {
  text: string;
  source: EvidenceSource;
}

export type CriterionKey =
  | "problemSolutionFit"
  | "useCaseRelevance"
  | "purchasingCapacity"
  | "painIntensity"
  | "decisionMakerAccess"
  | "geographicFeasibility"
  | "existingCustomerSimilarity";

export interface ScoreLine {
  criterion: CriterionKey;
  label: string;
  // Configured weight, as a percentage of all criteria.
  weight: number;
  // 1-5 from the model, or null when there was no basis to rate it.
  rating: number | null;
  // Points this criterion added to the fit score (0-100 overall).
  points: number;
  rationale: string;
}

export type ConfidenceLevel = "High" | "Medium" | "Low";

export interface IcpDetails {
  version: 2;
  origin: SegmentOrigin;
  subIndustry: string;
  businessModel: string;
  revenueRange: string;
  marketMaturity: string;
  operationalComplexity: string;
  technologyMaturity: string;
  useCases: string[];
  personas: Persona[];
  decisionProcess: string;
  painPoints: PainPoint[];
  existingAlternatives: string[];
  purchasingBehaviour: { pattern: string; frequency: string; salesCycle: string };
  triggerEvents: string[];
  buyingSignals: BuyingSignal[];
  whyTheyNeedIt: string;
  whyWeCanServe: string;
  // Why an adjacent industry has the same problem.
  fitMechanism: string;
  differentiator: string;
  dealValue: { range: string; basis: string };
  evidence: EvidenceItem[];
  scoreBreakdown: ScoreLine[];
  scoreNote: string;
  confidence: { score: number; level: ConfidenceLevel; reasoning: string; factors: string[] };
}

// One ICP. The flat fields are kept for the existing columns, the edit
// form and prospect discovery; `details` holds the full profile.
export interface IcpDraft {
  name: string;
  description: string;
  industry: string[];
  companySize: string;
  geography: string[];
  buyerPersonas: string[];
  painPoints: string[];
  buyingSignals: string[];
  budgetPotential: string;
  confidenceScore: number;
  reasoning: string;
  evidence: string[];
  assumptions: string[];
  fitScore: number | null;
  confidenceLevel: ConfidenceLevel;
  details: IcpDetails;
}

export interface RejectedSegment {
  name: string;
  reason: string;
}

export interface GenerationSummary {
  method: "ai" | "demo";
  candidatesConsidered: number;
  rejected: RejectedSegment[];
  problemCore: string;
}
