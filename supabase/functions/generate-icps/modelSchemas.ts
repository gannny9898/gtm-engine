// Validation for the model's raw replies. Deliberately forgiving about
// small format slips (a string where an object was asked, a missing
// optional field), strict about what an ICP cannot do without
// (a name and an industry). Invalid segments are dropped one by one
// rather than failing the whole run.
import { z } from "npm:zod@4.6.7";

const str = z.string().trim().catch("");
const strList = z
  .array(z.unknown())
  .catch([])
  .transform((items) =>
    items
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 6)
  );
const required = z.string().trim().min(1);

const origin = z.enum(["stated", "existing_customer", "adjacent"]).catch("adjacent");

// ----- Stage 1: discovery -----
export const problemCoreSchema = z
  .object({
    jobToBeDone: str,
    outcome: str,
    deliveryConstraints: strList,
    poorFit: strList,
  })
  .catch({ jobToBeDone: "", outcome: "", deliveryConstraints: [], poorFit: [] });
export type ProblemCore = z.infer<typeof problemCoreSchema>;

export const candidateSchema = z.object({
  id: str,
  name: required,
  industry: required,
  subIndustry: str,
  businessModel: str,
  primaryUseCase: str,
  decisionMaker: str,
  purchasingBehaviour: str,
  primaryPain: str,
  origin,
  fitMechanism: str,
  preliminaryFit: z.coerce.number().min(1).max(5).catch(3),
});
export type Candidate = z.infer<typeof candidateSchema>;

export const discoverySchema = z.object({
  problemCore: problemCoreSchema,
  candidates: z.array(z.unknown()).min(1),
});

// ----- Stage 2: profiling -----
const personaRole = z
  .enum(["economic_buyer", "champion", "user", "influencer", "gatekeeper", "unknown"])
  .catch("unknown");

const persona = z.union([
  z.string().trim().min(1).transform((title) => ({ title, role: "unknown" as const })),
  z.object({ title: required, role: personaRole }),
]);

const painPoint = z.union([
  z.string().trim().min(1).transform((text) => ({
    text,
    priority: "secondary" as const,
    basis: "inferred" as const,
    urgency: "unknown" as const,
  })),
  z.object({
    text: required,
    priority: z.enum(["primary", "secondary"]).catch("secondary"),
    basis: z.enum(["stated", "inferred"]).catch("inferred"),
    urgency: z.enum(["high", "medium", "low", "unknown"]).catch("unknown"),
  }),
]);

const sourceValue = z.string().trim().catch("inference");

const signal = z.union([
  z.string().trim().min(1).transform((text) => ({
    text,
    type: "potential" as const,
    source: "inference",
  })),
  z.object({
    text: required,
    type: z.enum(["potential", "verified"]).catch("potential"),
    source: sourceValue,
  }),
]);

const evidence = z.union([
  z.string().trim().min(1).transform((text) => ({ text, source: "inference" })),
  z.object({ text: required, source: sourceValue }),
]);

// Drops invalid elements instead of rejecting the whole list.
function listOf<T extends z.ZodType>(item: T, max = 6) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((values) =>
      values
        .map((value) => item.safeParse(value))
        .filter((result) => result.success)
        .map((result) => result.data as z.infer<T>)
        .slice(0, max)
    );
}

const rating = z
  .union([
    z.null().transform(() => ({ score: null, rationale: "" })),
    z.coerce.number().min(1).max(5).transform((score) => ({ score: Math.round(score), rationale: "" })),
    z.object({
      score: z.union([z.null(), z.coerce.number().min(1).max(5).transform(Math.round)]).catch(null),
      rationale: str,
    }),
  ])
  .catch({ score: null, rationale: "" });

export const ratingsSchema = z
  .object({
    problemSolutionFit: rating,
    useCaseRelevance: rating,
    purchasingCapacity: rating,
    painIntensity: rating,
    decisionMakerAccess: rating,
    geographicFeasibility: rating,
    existingCustomerSimilarity: rating,
  })
  .catch({
    problemSolutionFit: { score: null, rationale: "" },
    useCaseRelevance: { score: null, rationale: "" },
    purchasingCapacity: { score: null, rationale: "" },
    painIntensity: { score: null, rationale: "" },
    decisionMakerAccess: { score: null, rationale: "" },
    geographicFeasibility: { score: null, rationale: "" },
    existingCustomerSimilarity: { score: null, rationale: "" },
  });

export const profileSchema = z.object({
  candidateId: str,
  name: required,
  summary: str,
  industry: required,
  subIndustry: str,
  businessModel: str,
  companySize: str,
  revenueRange: str,
  geography: strList,
  marketMaturity: str,
  operationalComplexity: str,
  technologyMaturity: str,
  useCases: strList,
  buyerPersonas: listOf(persona),
  decisionProcess: str,
  painPoints: listOf(painPoint),
  existingAlternatives: strList,
  purchasingBehaviour: z
    .object({ pattern: str, frequency: str, salesCycle: str })
    .catch({ pattern: "", frequency: "", salesCycle: "" }),
  triggerEvents: strList,
  buyingSignals: listOf(signal),
  whyTheyNeedIt: str,
  whyWeCanServe: str,
  fitMechanism: str,
  differentiator: str,
  dealValue: z.object({ range: str, basis: str }).catch({ range: "", basis: "" }),
  ratings: ratingsSchema,
  evidence: listOf(evidence),
  assumptions: strList,
  confidenceReasoning: str,
});
export type Profile = z.infer<typeof profileSchema>;

export const profilesSchema = z.object({
  icps: z.array(z.unknown()).min(1),
});
