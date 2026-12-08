
import { supabase } from "../supabaseClient";

// Read-only queries for the dashboard. Every number comes from the
// database (RLS limits results to the signed-in user's rows).

export interface WorkspaceStats {
  businesses: number;
  icps: number;
  approvedIcps: number;
  prospects: number;
  demoProspects: number;
}

export type ActivityType = "business" | "analysis" | "icps" | "approval" | "prospects";

export interface ActivityItem {
  id: string;
  type: ActivityType;
  businessId: string;
  title: string;
  detail: string;
  isDemo: boolean;
  timestamp: string;
}

async function countRows(
  table: string,
  filter?: { column: string; value: boolean }
): Promise<number> {
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  if (filter) query = query.eq(filter.column, filter.value);

  const { count, error } = await query;
  if (error) {
    throw new Error(`Could not count ${table}: ${error.message}`);
  }
  return count ?? 0;
}

export async function getWorkspaceStats(): Promise<WorkspaceStats> {
  const [businesses, icps, approvedIcps, prospects, demoProspects] = await Promise.all([
    countRows("businesses"),
    countRows("icps"),
    countRows("icps", { column: "is_approved", value: true }),
    countRows("prospects"),
    countRows("prospects", { column: "is_demo", value: true }),
  ]);

  return { businesses, icps, approvedIcps, prospects, demoProspects };
}

// Rows inserted in one request share the same created_at, so we group
// them into a single activity item (e.g. "3 ICPs generated").
function groupByBatch<T extends { business_id: string; created_at: string }>(rows: T[]) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = `${row.business_id}|${row.created_at}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()];
}

// Recent activity built from real timestamps in each table.
export async function getRecentActivity(
  businessNames: Map<string, string>,
  limit = 8
): Promise<ActivityItem[]> {
  const [businesses, analyses, icps, approvals, prospects] = await Promise.all([
    supabase.from("businesses").select("id, business_name, created_at")
      .order("created_at", { ascending: false }).limit(limit),
    supabase.from("business_analyses").select("id, business_id, is_demo, created_at")
      .order("created_at", { ascending: false }).limit(limit),
    supabase.from("icps").select("id, business_id, is_demo, created_at")
      .order("created_at", { ascending: false }).limit(50),
    supabase.from("icps").select("id, business_id, name, approved_at, is_demo")
      .eq("is_approved", true).not("approved_at", "is", null)
      .order("approved_at", { ascending: false }).limit(limit),
    supabase.from("prospects").select("id, business_id, is_demo, created_at")
      .order("created_at", { ascending: false }).limit(100),
  ]);

  const failed = [businesses, analyses, icps, approvals, prospects].find((result) => result.error);
  if (failed?.error) {
    throw new Error("Could not load recent activity: " + failed.error.message);
  }

  const nameOf = (businessId: string) => businessNames.get(businessId) ?? "a business";
  const items: ActivityItem[] = [];

  for (const row of businesses.data ?? []) {
    items.push({
      id: `business-${row.id}`, type: "business", businessId: row.id,
      title: "Business added", detail: row.business_name,
      isDemo: false, timestamp: row.created_at,
    });
  }

  for (const row of analyses.data ?? []) {
    items.push({
      id: `analysis-${row.id}`, type: "analysis", businessId: row.business_id,
      title: row.is_demo ? "Demo analysis created" : "AI analysis completed",
      detail: nameOf(row.business_id), isDemo: row.is_demo, timestamp: row.created_at,
    });
  }

  for (const batch of groupByBatch(icps.data ?? [])) {
    const first = batch[0];
    items.push({
      id: `icps-${first.id}`, type: "icps", businessId: first.business_id,
      title: `${batch.length} ICP${batch.length === 1 ? "" : "s"} generated`,
      detail: nameOf(first.business_id), isDemo: first.is_demo, timestamp: first.created_at,
    });
  }

  for (const row of approvals.data ?? []) {
    items.push({
      id: `approval-${row.id}`, type: "approval", businessId: row.business_id,
      title: "ICP approved", detail: `${row.name} · ${nameOf(row.business_id)}`,
      isDemo: row.is_demo, timestamp: row.approved_at as string,
    });
  }

  for (const batch of groupByBatch(prospects.data ?? [])) {
    const first = batch[0];
    items.push({
      id: `prospects-${first.id}`, type: "prospects", businessId: first.business_id,
      title: `${batch.length} prospect${batch.length === 1 ? "" : "s"} discovered`,
      detail: nameOf(first.business_id), isDemo: first.is_demo, timestamp: first.created_at,
    });
  }

  return items
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit);
}
