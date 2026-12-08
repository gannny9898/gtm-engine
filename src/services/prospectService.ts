
import { discoverProspectsResponseSchema } from "../lib/schemas";
import { supabase } from "../supabaseClient";
import type { SavedIcp } from "../types/icp";
import type { SavedProspect } from "../types/prospect";
import { callFunction } from "./functionsClient";

interface ProspectRow {
  id: string;
  business_id: string;
  icp_id: string;
  company_name: string;
  website: string | null;
  industry: string;
  employee_count: number | null;
  location: string;
  contact_name: string;
  job_title: string;
  email: string | null;
  linkedin_url: string | null;
  match_score: number;
  match_reasons: string[];
  source: string;
  is_demo: boolean;
}

function toSavedProspect(row: ProspectRow): SavedProspect {
  return {
    id: row.id,
    businessId: row.business_id,
    matchedIcpId: row.icp_id,
    companyName: row.company_name,
    website: row.website ?? "",
    industry: row.industry,
    employeeCount: row.employee_count,
    location: row.location,
    contactName: row.contact_name,
    jobTitle: row.job_title,
    email: row.email,
    linkedinUrl: row.linkedin_url,
    matchScore: row.match_score,
    matchReason: row.match_reasons,
    source: row.source,
    isDemo: row.is_demo,
  };
}

export async function listProspects(businessId: string): Promise<SavedProspect[]> {
  const { data, error } = await supabase
    .from("prospects")
    .select("*")
    .eq("business_id", businessId)
    .order("match_score", { ascending: false });

  if (error) {
    throw new Error("Could not load prospects: " + error.message);
  }

  return (data as ProspectRow[]).map(toSavedProspect);
}

// Finds prospects for the given ICPs (server-side) and saves them.
// Existing prospects for these ICPs are replaced.
export async function discoverProspects(
  businessId: string,
  icps: SavedIcp[]
): Promise<SavedProspect[]> {
  const result = await callFunction(
    "discover-prospects",
    {
      icps: icps.map((icp) => ({
        id: icp.id,
        name: icp.name,
        industry: icp.industry,
        companySize: icp.companySize,
        geography: icp.geography,
        buyerPersonas: icp.buyerPersonas,
      })),
    },
    discoverProspectsResponseSchema
  );

  const icpIds = icps.map((icp) => icp.id);

  const { error: deleteError } = await supabase
    .from("prospects")
    .delete()
    .in("icp_id", icpIds);

  if (deleteError) {
    throw new Error("Could not replace old prospects: " + deleteError.message);
  }

  // Only keep results for ICPs we asked about.
  const rows = result.prospects
    .filter((prospect) => icpIds.includes(prospect.icpId))
    .map((prospect) => ({
      business_id: businessId,
      icp_id: prospect.icpId,
      company_name: prospect.companyName,
      website: prospect.website,
      industry: prospect.industry,
      employee_count: prospect.employeeCount,
      location: prospect.location,
      contact_name: prospect.contactName,
      job_title: prospect.jobTitle,
      email: prospect.email,
      linkedin_url: prospect.linkedinUrl,
      match_score: Math.round(prospect.matchScore),
      match_reasons: prospect.matchReasons,
      source: prospect.source,
      external_id: prospect.externalId,
      is_demo: prospect.isDemo,
    }));

  if (rows.length > 0) {
    const { error } = await supabase.from("prospects").insert(rows);
    if (error) {
      throw new Error("Could not save prospects: " + error.message);
    }
  }

  return listProspects(businessId);
}
