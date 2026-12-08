
import { supabase } from "../supabaseClient";
import type { Business, BusinessInput } from "../types/business";

// Shape of a row in the "businesses" table (snake_case columns).
interface BusinessRow {
  id: string;
  created_at: string;
  business_name: string;
  business_type: string | null;
  problem: string | null;
  solution: string | null;
  target_geography: string | null;
  business_model: string | null;
  average_deal_size: string | null;
  industries: string | null;
  website: string | null;
  existing_customers: string | null;
  competitors: string | null;
}

function toBusiness(row: BusinessRow): Business {
  return {
    id: row.id,
    createdAt: row.created_at,
    businessName: row.business_name,
    businessType: row.business_type ?? "",
    problem: row.problem ?? "",
    solution: row.solution ?? "",
    targetGeography: row.target_geography ?? "",
    businessModel: row.business_model ?? "",
    averageDealSize: row.average_deal_size ?? "",
    industries: row.industries ?? "",
    website: row.website ?? "",
    existingCustomers: row.existing_customers ?? "",
    competitors: row.competitors ?? "",
  };
}

// Turns a saved business back into plain form fields (for Edge Functions).
export function toBusinessInput(business: Business): BusinessInput {
  const { id: _id, createdAt: _createdAt, ...input } = business;
  return input;
}

export async function createBusiness(input: BusinessInput): Promise<Business> {
  const { data, error } = await supabase
    .from("businesses")
    .insert({
      business_name: input.businessName,
      business_type: input.businessType,
      problem: input.problem,
      solution: input.solution,
      target_geography: input.targetGeography,
      business_model: input.businessModel,
      average_deal_size: input.averageDealSize,
      industries: input.industries,
      website: input.website,
      existing_customers: input.existingCustomers,
      competitors: input.competitors,
    })
    .select()
    .single();

  if (error) {
    throw new Error("Could not save business: " + error.message);
  }

  return toBusiness(data as BusinessRow);
}

export async function listBusinesses(): Promise<Business[]> {
  const { data, error } = await supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Could not load businesses: " + error.message);
  }

  return (data as BusinessRow[]).map(toBusiness);
}
