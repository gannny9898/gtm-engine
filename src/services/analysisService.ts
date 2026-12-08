
import { analysisSchema, analyzeResponseSchema } from "../lib/schemas";
import { supabase } from "../supabaseClient";
import type { SavedAnalysis } from "../types/analysis";
import type { Business } from "../types/business";
import { toBusinessInput } from "./businessService";
import { callFunction } from "./functionsClient";

interface AnalysisRow {
  id: string;
  business_id: string;
  analysis: unknown;
  is_demo: boolean;
  created_at: string;
}

function toSavedAnalysis(row: AnalysisRow): SavedAnalysis {
  // Validate the stored JSON before the UI uses it.
  const parsed = analysisSchema.safeParse(row.analysis);
  if (!parsed.success) {
    throw new Error("The saved analysis has an unexpected format.");
  }

  return {
    id: row.id,
    businessId: row.business_id,
    analysis: parsed.data,
    isDemo: row.is_demo,
    createdAt: row.created_at,
  };
}

// Runs the AI analysis (server-side) and saves the result.
export async function analyzeBusiness(business: Business): Promise<SavedAnalysis> {
  const result = await callFunction(
    "analyze-business",
    { ...toBusinessInput(business) },
    analyzeResponseSchema
  );

  const { data, error } = await supabase
    .from("business_analyses")
    .insert({
      business_id: business.id,
      analysis: result.analysis,
      is_demo: result.isDemo,
    })
    .select()
    .single();

  if (error) {
    throw new Error("Could not save analysis: " + error.message);
  }

  return toSavedAnalysis(data as AnalysisRow);
}

// Gets the most recent analysis for a business (or null if none yet).
export async function getLatestAnalysis(businessId: string): Promise<SavedAnalysis | null> {
  const { data, error } = await supabase
    .from("business_analyses")
    .select("*")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error("Could not load analysis: " + error.message);
  }

  return data ? toSavedAnalysis(data as AnalysisRow) : null;
}
