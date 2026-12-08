// Validation schemas for data going in and out of the Edge Functions.
// The frontend has matching schemas in src/lib/schemas.ts.
import { z } from "npm:zod@4.6.7";

const text = z.string().trim();
const textList = z.array(text.min(1)).max(15);
const score = z.coerce.number().min(0).max(100).transform(Math.round);

// ----- Business (what the form submits) -----
export const businessInputSchema = z.object({
  businessName: z.string({ error: "Business name is required." })
    .trim()
    .min(1, "Business name is required."),
  businessType: text.default(""),
  problem: text.default(""),
  solution: text.default(""),
  targetGeography: text.default(""),
  businessModel: text.default(""),
  averageDealSize: text.default(""),
  industries: text.default(""),
  website: text.default(""),
  existingCustomers: text.default(""),
  competitors: text.default(""),
});
export type BusinessInput = z.infer<typeof businessInputSchema>;

// ----- Business analysis (same shape the UI already displays) -----
export const analysisSchema = z.object({
  business_summary: text.min(1),
  offering: text.min(1),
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
export type BusinessAnalysis = z.infer<typeof analysisSchema>;

// ----- ICP hypothesis (same fields as src/types/icp.ts, without id) -----
export const icpDraftSchema = z.object({
  name: text.min(1),
  description: text.min(1),
  industry: textList.min(1),
  companySize: text.min(1),
  geography: textList.min(1),
  buyerPersonas: textList.min(1),
  painPoints: textList.min(1),
  buyingSignals: textList,
  budgetPotential: text,
  confidenceScore: score,
  reasoning: text,
  evidence: textList,
  assumptions: textList,
});
export type IcpDraft = z.infer<typeof icpDraftSchema>;

export const icpListSchema = z.object({
  icps: z.array(icpDraftSchema).min(1).max(6),
});

// ----- ICP sent to the prospect finder -----
export const icpTargetSchema = z.object({
  id: text.min(1),
  name: text,
  industry: z.array(text),
  companySize: text,
  geography: z.array(text),
  buyerPersonas: z.array(text),
});
export type IcpTarget = z.infer<typeof icpTargetSchema>;
