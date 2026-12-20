// Validation schemas for data coming back from Edge Functions and the
// database. We never display data until it passes these checks.
// (The Edge Functions have matching schemas in supabase/functions/_shared/schemas.ts.)
import { z } from "zod";

const text = z.string().trim();
const textList = z.array(z.string()).default([]);
const score = z.coerce.number().min(0).max(100);

export const analysisSchema = z.object({
  business_summary: text.min(1),
  offering: text,
  problems_solved: textList,
  customer_categories: textList,
  industries: textList,
  buyer_personas: textList,
  buying_signals: textList,
  assumptions: textList,
  missing_information: textList,
  confidence_score: score,
  confidence_reason: text,
});

// ----- ICP (v2) -----
// Mirrors supabase/functions/_shared/icpTypes.ts. Lenient defaults, because
// the same schema reads the `details` column, which is '{}' for ICPs
// created before v2.
const str = z.string().catch("");
const strList = z.array(z.string()).catch([]);

const evidenceSource = z.string().catch("inference");

export const icpDetailsSchema = z.object({
  version: z.literal(2),
  origin: z.enum(["stated", "existing_customer", "adjacent"]).catch("adjacent"),
  subIndustry: str,
  businessModel: str,
  revenueRange: str,
  marketMaturity: str,
  operationalComplexity: str,
  technologyMaturity: str,
  useCases: strList,
  personas: z.array(z.object({ title: z.string(), role: z.string().catch("unknown") })).catch([]),
  decisionProcess: str,
  painPoints: z
    .array(
      z.object({
        text: z.string(),
        priority: z.enum(["primary", "secondary"]).catch("secondary"),
        basis: z.enum(["stated", "inferred", "user"]).catch("inferred"),
        urgency: z.string().catch("unknown"),
      })
    )
    .catch([]),
  existingAlternatives: strList,
  purchasingBehaviour: z
    .object({ pattern: str, frequency: str, salesCycle: str })
    .catch({ pattern: "", frequency: "", salesCycle: "" }),
  triggerEvents: strList,
  buyingSignals: z
    .array(
      z.object({
        text: z.string(),
        type: z.enum(["potential", "verified", "user"]).catch("potential"),
        source: evidenceSource,
      })
    )
    .catch([]),
  whyTheyNeedIt: str,
  whyWeCanServe: str,
  fitMechanism: str,
  differentiator: str,
  dealValue: z.object({ range: str, basis: str }).catch({ range: "", basis: "" }),
  evidence: z.array(z.object({ text: z.string(), source: evidenceSource })).catch([]),
  scoreBreakdown: z
    .array(
      z.object({
        criterion: z.string(),
        label: z.string(),
        weight: z.number(),
        rating: z.number().nullable(),
        points: z.number(),
        rationale: str,
      })
    )
    .catch([]),
  scoreNote: str,
  confidence: z
    .object({
      score: z.number(),
      level: z.string(),
      reasoning: str,
      factors: strList,
    })
    .catch({ score: 0, level: "", reasoning: "", factors: [] }),
});

export const icpDraftSchema = z.object({
  name: text.min(1),
  description: text,
  industry: textList,
  companySize: text,
  geography: textList,
  buyerPersonas: textList,
  painPoints: textList,
  buyingSignals: textList,
  budgetPotential: text,
  confidenceScore: score,
  reasoning: text,
  evidence: textList,
  assumptions: textList,
  fitScore: score.nullable().default(null),
  confidenceLevel: z.enum(["High", "Medium", "Low"]).optional(),
  details: icpDetailsSchema.nullable().catch(null),
});

export const generationSummarySchema = z.object({
  method: z.enum(["ai", "demo"]),
  candidatesConsidered: z.number(),
  rejected: z.array(z.object({ name: z.string(), reason: z.string() })),
  problemCore: z.string(),
});

export const prospectResultSchema = z.object({
  icpId: text.min(1),
  externalId: text,
  companyName: text.min(1),
  website: z.string().nullable(),
  industry: text,
  employeeCount: z.number().int().nullable(),
  location: text,
  contactName: text,
  jobTitle: text,
  email: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  matchScore: score,
  matchReasons: textList,
  source: z.enum(["demo", "apollo", "clay"]),
  isDemo: z.boolean(),
});

// ----- Edge Function responses -----
const demoInfo = {
  isDemo: z.boolean(),
  notice: z.string().nullable(),
};

export const analyzeResponseSchema = z.object({
  analysis: analysisSchema,
  ...demoInfo,
});

export const generateIcpsResponseSchema = z.object({
  icps: z.array(icpDraftSchema).min(1),
  summary: generationSummarySchema.optional(),
  ...demoInfo,
});

export const discoverProspectsResponseSchema = z.object({
  prospects: z.array(prospectResultSchema),
  provider: z.string(),
  ...demoInfo,
});
