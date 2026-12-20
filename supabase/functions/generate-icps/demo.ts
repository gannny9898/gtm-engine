// Demo ICPs, used only when the AI API is unavailable.
//
// This is NOT market research. Without the model there is no way to find
// adjacent industries or to judge fit, so the demo:
// - makes one segment per distinct thing the user actually entered
//   (each industry, the existing customers, each analysis category),
// - never splits a segment by company size to look varied,
// - leaves the fit score empty ("not scored"),
// - caps confidence at Low and says why.
import type { BusinessAnalysis, BusinessInput } from "../_shared/schemas.ts";
import type { IcpDraft, SegmentOrigin } from "../_shared/icpTypes.ts";
import { splitList } from "../_shared/text.ts";
import { assembleIcp, compareIcps, MAX_ICPS, type ProfileInput } from "./assemble.ts";
import { SCORING_CRITERIA } from "./scoring.ts";
import { selectDistinct } from "./similarity.ts";

interface SeedSegment {
  label: string;
  industry: string;
  origin: SegmentOrigin;
  basis: string;
}

const NOT_ASSESSED = "Not assessed: demo mode has no AI to judge this.";

export function buildDemoIcps(business: BusinessInput, analysis: BusinessAnalysis): IcpDraft[] {
  const seeds: SeedSegment[] = [
    ...splitList(business.industries).map((industry) => ({
      label: industry,
      industry,
      origin: "stated" as const,
      basis: `You listed “${industry}” as an industry you serve.`,
    })),
    ...(business.existingCustomers.trim()
      ? [{
        label: "Lookalikes of your existing customers",
        industry: "",
        origin: "existing_customer" as const,
        basis: `Based on the existing customers you listed: ${business.existingCustomers.trim()}.`,
      }]
      : []),
    ...analysis.customer_categories.map((category) => ({
      label: category,
      industry: category,
      origin: "adjacent" as const,
      basis: `Customer category suggested by the business analysis: “${category}”.`,
    })),
  ];

  if (seeds.length === 0) {
    seeds.push({
      label: "Unspecified segment",
      industry: "",
      origin: "adjacent",
      basis: "No industries, customers or categories were provided.",
    });
  }

  const geography = splitList(business.targetGeography);
  const personas = analysis.buyer_personas.slice(0, 3).map((title) => ({ title, role: "unknown" as const }));
  const statedPain = business.problem.trim();
  const inferredPains = analysis.problems_solved.filter((pain) => pain !== statedPain).slice(0, 2);
  const competitors = splitList(business.competitors);
  const unrated = Object.fromEntries(
    SCORING_CRITERIA.map(({ key }) => [key, { score: null, rationale: NOT_ASSESSED }]),
  ) as ProfileInput["ratings"];

  const drafts = seeds.map((seed) => {
    const profile: ProfileInput = {
      name: seed.label,
      summary:
        `Demo segment built only from your inputs (${seed.basis.replace(/\.$/, "")}). ` +
        "It has not been researched or scored.",
      industry: seed.industry,
      subIndustry: "",
      businessModel: "",
      companySize: "",
      revenueRange: "",
      geography,
      marketMaturity: "",
      operationalComplexity: "",
      technologyMaturity: "",
      useCases: business.solution ? [business.solution] : [],
      buyerPersonas: personas,
      decisionProcess: "",
      painPoints: [
        ...(statedPain
          ? [{ text: statedPain, priority: "primary" as const, basis: "stated" as const, urgency: "unknown" as const }]
          : []),
        ...inferredPains.map((text) => ({
          text,
          priority: "secondary" as const,
          basis: "inferred" as const,
          urgency: "unknown" as const,
        })),
      ],
      existingAlternatives: competitors,
      purchasingBehaviour: { pattern: "", frequency: "", salesCycle: "" },
      triggerEvents: [],
      buyingSignals: analysis.buying_signals.slice(0, 3).map((text) => ({
        text,
        type: "potential" as const,
        source: "analysis",
      })),
      whyTheyNeedIt: seed.basis,
      whyWeCanServe: "",
      fitMechanism: "",
      differentiator: "",
      dealValue: {
        range: business.averageDealSize,
        basis: business.averageDealSize ? "Your average deal size, not adjusted for this segment." : "",
      },
      ratings: unrated,
      evidence: [{
        text: seed.basis,
        source: seed.origin === "stated"
          ? "industries"
          : seed.origin === "existing_customer"
          ? "existingCustomers"
          : "analysis",
      }],
      assumptions: [
        "Demo output generated without AI. It is not market research.",
        "Segments come only from your inputs; adjacent industries were not explored.",
        "Buyer personas, pain points and signals are shared across demo segments.",
      ],
      confidenceReasoning: "Demo output: built from your inputs only, without AI analysis or market data.",
    };

    return assembleIcp(profile, {
      business,
      missingInformationCount: analysis.missing_information.length,
      isDemo: true,
      claimedOrigin: seed.origin,
      fallbackGeography: geography,
    });
  });

  // Demo segments share personas and pains, so only the segment itself
  // (name + industry) is compared; repeated inputs collapse into one.
  drafts.sort(compareIcps);
  return selectDistinct(
    drafts,
    (icp) => ({
      industry: `${icp.name} ${icp.industry.join(" ")}`,
      useCase: "",
      buyer: "",
      pain: "",
      purchasing: "",
      businessModel: "",
    }),
    (icp) => icp.name,
    MAX_ICPS,
  ).kept;
}
