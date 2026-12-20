
import { generateIcpsResponseSchema, icpDetailsSchema } from "../lib/schemas";
import { supabase } from "../supabaseClient";
import type { SavedAnalysis } from "../types/analysis";
import type { Business } from "../types/business";
import type { GenerationSummary, IcpDetails, IcpEdits, SavedIcp } from "../types/icp";
import { applyEditsToDetails } from "../lib/icpEdits";
import { toBusinessInput } from "./businessService";
import { callFunction } from "./functionsClient";

interface IcpRow {
  id: string;
  business_id: string;
  name: string;
  description: string;
  industries: string[];
  company_size: string;
  geographies: string[];
  buyer_personas: string[];
  pain_points: string[];
  buying_signals: string[];
  budget_potential: string;
  confidence_score: number;
  reasoning: string;
  evidence: string[];
  assumptions: string[];
  is_selected: boolean;
  is_approved: boolean;
  is_demo: boolean;
  fit_score: number | null;
  confidence_level: string | null;
  details: unknown;
}

// `details` is '{}' for ICPs created before v2; those get null.
function parseDetails(value: unknown): IcpDetails | null {
  const parsed = icpDetailsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function toSavedIcp(row: IcpRow): SavedIcp {
  return {
    id: row.id,
    businessId: row.business_id,
    name: row.name,
    description: row.description,
    industry: row.industries,
    companySize: row.company_size,
    geography: row.geographies,
    buyerPersonas: row.buyer_personas,
    painPoints: row.pain_points,
    buyingSignals: row.buying_signals,
    budgetPotential: row.budget_potential,
    confidenceScore: row.confidence_score,
    reasoning: row.reasoning,
    evidence: row.evidence,
    assumptions: row.assumptions,
    isSelected: row.is_selected,
    isApproved: row.is_approved,
    isDemo: row.is_demo,
    fitScore: row.fit_score ?? null,
    confidenceLevel: row.confidence_level ?? "",
    details: parseDetails(row.details),
  };
}

export async function listIcps(businessId: string): Promise<SavedIcp[]> {
  const { data, error } = await supabase
    .from("icps")
    .select("*")
    .eq("business_id", businessId)
    .order("fit_score", { ascending: false, nullsFirst: false })
    .order("confidence_score", { ascending: false });

  if (error) {
    throw new Error("Could not load ICPs: " + error.message);
  }

  return (data as IcpRow[]).map(toSavedIcp);
}

export interface IcpGenerationResult {
  icps: SavedIcp[];
  summary: GenerationSummary | null;
}

// Generates ICPs from the business + analysis and saves them.
// Any previous ICPs for this business (and their prospects) are replaced.
export async function generateIcps(
  business: Business,
  savedAnalysis: SavedAnalysis
): Promise<IcpGenerationResult> {
  const result = await callFunction(
    "generate-icps",
    { business: toBusinessInput(business), analysis: savedAnalysis.analysis },
    generateIcpsResponseSchema
  );

  const { error: deleteError } = await supabase
    .from("icps")
    .delete()
    .eq("business_id", business.id);

  if (deleteError) {
    throw new Error("Could not replace old ICPs: " + deleteError.message);
  }

  const rows = result.icps.map((icp) => ({
    business_id: business.id,
    analysis_id: savedAnalysis.id,
    name: icp.name,
    description: icp.description,
    industries: icp.industry,
    company_size: icp.companySize,
    geographies: icp.geography,
    buyer_personas: icp.buyerPersonas,
    pain_points: icp.painPoints,
    buying_signals: icp.buyingSignals,
    budget_potential: icp.budgetPotential,
    confidence_score: Math.round(icp.confidenceScore),
    reasoning: icp.reasoning,
    evidence: icp.evidence,
    assumptions: icp.assumptions,
    is_demo: result.isDemo,
    fit_score: icp.fitScore === null ? null : Math.round(icp.fitScore),
    confidence_level: icp.confidenceLevel ?? "",
    details: icp.details ?? {},
  }));

  const { error } = await supabase.from("icps").insert(rows);

  if (error) {
    throw new Error("Could not save ICPs: " + error.message);
  }

  return { icps: await listIcps(business.id), summary: result.summary ?? null };
}

// Selecting/deselecting an ICP. Deselecting also removes its approval.
export async function setIcpSelected(icpId: string, isSelected: boolean): Promise<void> {
  const changes = isSelected
    ? { is_selected: true }
    : { is_selected: false, is_approved: false, approved_at: null };

  const { error } = await supabase.from("icps").update(changes).eq("id", icpId);

  if (error) {
    throw new Error("Could not update ICP selection: " + error.message);
  }
}

// Saves edits. Returns the updated structured profile (null before v2).
export async function updateIcpDetails(icp: SavedIcp, edits: IcpEdits): Promise<IcpDetails | null> {
  const details = icp.details ? applyEditsToDetails(icp.details, edits) : null;

  const { error } = await supabase
    .from("icps")
    .update({
      name: edits.name,
      description: edits.description,
      industries: edits.industry,
      company_size: edits.companySize,
      geographies: edits.geography,
      buyer_personas: edits.buyerPersonas,
      pain_points: edits.painPoints,
      buying_signals: edits.buyingSignals,
      budget_potential: edits.budgetPotential,
      ...(details ? { details } : {}),
    })
    .eq("id", icp.id);

  if (error) {
    throw new Error("Could not save ICP changes: " + error.message);
  }
  return details;
}

// Approves every selected ICP and un-approves the rest.
export async function approveSelectedIcps(businessId: string): Promise<SavedIcp[]> {
  const { error: approveError } = await supabase
    .from("icps")
    .update({ is_approved: true, approved_at: new Date().toISOString() })
    .eq("business_id", businessId)
    .eq("is_selected", true);

  if (approveError) {
    throw new Error("Could not approve ICPs: " + approveError.message);
  }

  const { error: resetError } = await supabase
    .from("icps")
    .update({ is_approved: false, approved_at: null })
    .eq("business_id", businessId)
    .eq("is_selected", false);

  if (resetError) {
    throw new Error("Could not update ICP approvals: " + resetError.message);
  }

  return listIcps(businessId);
}
