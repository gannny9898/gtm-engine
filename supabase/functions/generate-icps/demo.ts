// Demo ICPs used when the AI API is unavailable.
// They are derived from the business + analysis, so every business gets
// its own set (not the same three hardcoded cards).
import type { BusinessAnalysis, BusinessInput, IcpDraft } from "../_shared/schemas.ts";
import { firstNonEmpty, splitList } from "../_shared/text.ts";

const SEGMENTS = [
  { label: "Small", size: "10–50 employees", budget: "Low to Medium" },
  { label: "Mid-market", size: "50–250 employees", budget: "Medium to High" },
  { label: "Enterprise", size: "250–1,000 employees", budget: "High" },
];

export function buildDemoIcps(
  business: BusinessInput,
  analysis: BusinessAnalysis,
): IcpDraft[] {
  const industries = firstNonEmpty(
    splitList(business.industries),
    analysis.industries,
    analysis.customer_categories,
    ["General B2B"],
  );
  const geography = firstNonEmpty(splitList(business.targetGeography), ["Global"]);
  const personas = firstNonEmpty(analysis.buyer_personas, ["Founder / CEO"]);
  const painPoints = firstNonEmpty(
    analysis.problems_solved,
    business.problem ? [business.problem] : [],
    ["Inefficient existing processes"],
  );
  const signals = firstNonEmpty(analysis.buying_signals, ["Recent growth or hiring"]);

  return SEGMENTS.map((segment, index) => {
    const industry = industries[index % industries.length];

    return {
      name: `${segment.label} ${industry} companies`,
      description:
        `${segment.label} ${industry} organisations in ${geography.join(", ")} ` +
        `that need: ${business.solution || "your solution"}.`,
      industry: [industry],
      companySize: segment.size,
      geography,
      buyerPersonas: personas.slice(0, 3),
      painPoints: painPoints.slice(0, 3),
      buyingSignals: signals.slice(0, 3),
      budgetPotential: segment.budget,
      confidenceScore: 65 - index * 8,
      reasoning:
        `${industry} companies of this size are likely to feel the problem ` +
        `"${painPoints[0]}" and have budget (${segment.budget}) to fix it.`,
      evidence: [`You listed ${industry} as a target industry or category.`],
      assumptions: [
        "Demo hypothesis generated without AI.",
        `Company size ${segment.size} is an assumed segment.`,
      ],
    };
  });
}
