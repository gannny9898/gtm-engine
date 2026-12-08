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
  ...demoInfo,
});

export const discoverProspectsResponseSchema = z.object({
  prospects: z.array(prospectResultSchema),
  provider: z.string(),
  ...demoInfo,
});
