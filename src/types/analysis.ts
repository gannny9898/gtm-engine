
import type { z } from "zod";
import type { analysisSchema } from "../lib/schemas";

// The AI analysis shape (defined once, in lib/schemas.ts).
export type BusinessAnalysis = z.infer<typeof analysisSchema>;

// An analysis saved in Supabase.
export interface SavedAnalysis {
  id: string;
  businessId: string;
  analysis: BusinessAnalysis;
  isDemo: boolean;
  createdAt: string;
}
