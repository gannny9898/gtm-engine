// The AI ICP pipeline.
//
//   1. Discovery (divergent): the model abstracts the problem, finds every
//      kind of organisation that has it, and proposes 6-8 candidate
//      segments across several dimensions.
//   2. Code: drop candidates that are near-duplicates (size never counts
//      as a difference) or adjacent industries with no stated mechanism.
//   3. Profiling (convergent): the model writes a full profile for each
//      remaining candidate and rates it against the scoring criteria.
//   4. Code: enforce the evidence rules, compute fit score and confidence,
//      check distinctness again on the full profiles, rank.
//
// The model caller is injected so the pipeline can be tested offline.
import type { BusinessAnalysis, BusinessInput } from "../_shared/schemas.ts";
import type { GenerationSummary, IcpDraft, RejectedSegment } from "../_shared/icpTypes.ts";
import { assembleIcp, compareIcps, icpSignature, MAX_ICPS } from "./assemble.ts";
import {
  type Candidate,
  candidateSchema,
  discoverySchema,
  type Profile,
  profileSchema,
  profilesSchema,
} from "./modelSchemas.ts";
import { DISCOVERY_PROMPT, PROFILE_PROMPT } from "./prompts.ts";
import { DEFAULT_WEIGHTS, type ScoringWeights } from "./scoring.ts";
import { selectDistinct } from "./similarity.ts";
import { splitList } from "../_shared/text.ts";

export type ModelCaller = (
  systemPrompt: string,
  userPrompt: string,
  options: { temperature: number; timeoutMs: number },
) => Promise<unknown>;

export async function runIcpPipeline(
  business: BusinessInput,
  analysis: BusinessAnalysis,
  callModel: ModelCaller,
  weights: ScoringWeights = DEFAULT_WEIGHTS,
): Promise<{ icps: IcpDraft[]; summary: GenerationSummary }> {
  const rejected: RejectedSegment[] = [];

  // ---- 1. Discovery ----
  const discovery = discoverySchema.parse(
    await callModel(DISCOVERY_PROMPT, JSON.stringify({ business, analysis }), {
      temperature: 0.7,
      timeoutMs: 50_000,
    }),
  );

  const candidates: Candidate[] = [];
  discovery.candidates.forEach((raw, index) => {
    const parsed = candidateSchema.safeParse(raw);
    if (!parsed.success) return;
    const candidate = { ...parsed.data, id: parsed.data.id || `c${index + 1}` };

    if (candidate.origin === "adjacent" && !candidate.fitMechanism) {
      rejected.push({
        name: candidate.name,
        reason: "Adjacent industry proposed without a concrete reason it has this problem.",
      });
      return;
    }
    candidates.push(candidate);
  });

  if (candidates.length === 0) {
    throw new Error("Discovery returned no usable candidate segments.");
  }

  // ---- 2. Distinct candidates, best first ----
  const ranked = [...candidates].sort((a, b) => b.preliminaryFit - a.preliminaryFit);
  const selection = selectDistinct(
    ranked,
    (candidate) => ({
      industry: `${candidate.industry} ${candidate.subIndustry}`,
      useCase: candidate.primaryUseCase,
      buyer: candidate.decisionMaker,
      pain: candidate.primaryPain,
      purchasing: candidate.purchasingBehaviour,
      businessModel: candidate.businessModel,
    }),
    (candidate) => candidate.name,
    MAX_ICPS,
  );
  rejected.push(...selection.rejected.map(({ item, reason }) => ({ name: item.name, reason })));

  // ---- 3. Profiling ----
  const profileReply = profilesSchema.parse(
    await callModel(
      PROFILE_PROMPT,
      JSON.stringify({
        business,
        analysis,
        problemCore: discovery.problemCore,
        segments: selection.kept,
      }),
      { temperature: 0.3, timeoutMs: 95_000 },
    ),
  );

  const profiles: Profile[] = profileReply.icps
    .map((raw) => profileSchema.safeParse(raw))
    .filter((result) => result.success)
    .map((result) => result.data);

  if (profiles.length === 0) {
    throw new Error("Profiling returned no valid ICPs.");
  }

  // ---- 4. Evidence rules, scoring, final distinctness ----
  const context = {
    business,
    missingInformationCount: analysis.missing_information.length,
    weights,
    isDemo: false,
    fallbackGeography: splitList(business.targetGeography),
  };

  const drafts = profiles.map((profile, index) => {
    const candidate =
      selection.kept.find((item) => item.id === profile.candidateId) ?? selection.kept[index];
    return assembleIcp(
      { ...profile, fitMechanism: profile.fitMechanism || candidate?.fitMechanism || "" },
      { ...context, claimedOrigin: candidate?.origin ?? "adjacent" },
    );
  });

  drafts.sort(compareIcps);
  const final = selectDistinct(drafts, icpSignature, (icp) => icp.name, MAX_ICPS);
  rejected.push(...final.rejected.map(({ item, reason }) => ({ name: item.name, reason })));

  const core = discovery.problemCore;
  return {
    icps: final.kept,
    summary: {
      method: "ai",
      candidatesConsidered: discovery.candidates.length,
      rejected,
      problemCore: [core.jobToBeDone, core.outcome].filter(Boolean).join(" → "),
    },
  };
}
