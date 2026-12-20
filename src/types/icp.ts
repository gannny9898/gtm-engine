import type { z } from "zod";
import type { generationSummarySchema, icpDetailsSchema } from "../lib/schemas";


export interface ICP {
    id: string;
  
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
  }
  
// The full v2 profile (sub-industry, use cases, structured pain points and
// signals, evidence sources, score breakdown, confidence).
export type IcpDetails = z.infer<typeof icpDetailsSchema>;
export type GenerationSummary = z.infer<typeof generationSummarySchema>;

// An ICP saved in Supabase, with its selection / approval state.
export interface SavedIcp extends ICP {
  businessId: string;
  isSelected: boolean;
  isApproved: boolean;
  isDemo: boolean;
  // 0-100, or null when not scored (demo, or created before v2).
  fitScore: number | null;
  // "High" | "Medium" | "Low", or "" for ICPs created before v2.
  confidenceLevel: string;
  // null for ICPs created before v2.
  details: IcpDetails | null;
}

// The ICP fields a user can edit.
export type IcpEdits = Pick<
  ICP,
  | "name"
  | "description"
  | "industry"
  | "companySize"
  | "geography"
  | "buyerPersonas"
  | "painPoints"
  | "buyingSignals"
  | "budgetPotential"
>;
