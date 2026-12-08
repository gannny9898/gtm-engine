// discover-prospects
// Input:  { icps: IcpTarget[] }   (the approved ICPs)
// Output: { prospects, isDemo, notice, provider }
import { z } from "npm:zod@4.6.7";
import { requireUser } from "../_shared/auth.ts";
import { HttpError, jsonResponse, readJsonBody, serve } from "../_shared/http.ts";
import { icpTargetSchema } from "../_shared/schemas.ts";
import { demoProvider, getConfiguredProvider } from "./providers/index.ts";
import type { ProspectProvider } from "./providers/index.ts";
import { scoreProspect } from "./scoring.ts";

const PROSPECTS_PER_ICP = 3;

const requestSchema = z.object({
  icps: z.array(icpTargetSchema).min(1).max(10),
});

serve(async (req) => {
  await requireUser(req);

  const parsed = requestSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) {
    throw new HttpError("Request must include at least one approved ICP.", 400);
  }
  const { icps } = parsed.data;

  let provider: ProspectProvider = getConfiguredProvider();
  let notice: string | null = null;

  const findAll = (source: ProspectProvider) =>
    Promise.all(icps.map((icp) => source.findCandidates(icp, PROSPECTS_PER_ICP)));

  let candidatesPerIcp;
  try {
    candidatesPerIcp = await findAll(provider);
  } catch (error) {
    console.error(`${provider.name} provider failed, using demo data:`, error);
    provider = demoProvider;
    candidatesPerIcp = await findAll(provider);
  }

  if (provider.name === "demo") {
    notice = "These are sample prospects (demo data). Connect Apollo or Clay for real companies.";
  }

  const prospects = icps.flatMap((icp, index) =>
    candidatesPerIcp[index].map((candidate) => {
      const { score, reasons } = scoreProspect(icp, candidate);
      return {
        ...candidate,
        icpId: icp.id,
        matchScore: score,
        matchReasons: reasons,
        source: provider.name,
        isDemo: provider.name === "demo",
      };
    })
  );

  prospects.sort((a, b) => b.matchScore - a.matchScore);

  return jsonResponse({
    prospects,
    isDemo: provider.name === "demo",
    notice,
    provider: provider.name,
  });
});
