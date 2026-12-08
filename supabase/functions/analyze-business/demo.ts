// Demo analysis used when the AI API is unavailable.
// It is built only from what the user typed, so it is clearly labelled
// as demo data in the UI.
import type { BusinessAnalysis, BusinessInput } from "../_shared/schemas.ts";
import { splitList } from "../_shared/text.ts";

export function buildDemoAnalysis(business: BusinessInput): BusinessAnalysis {
  const industries = splitList(business.industries);
  const geography = business.targetGeography || "your target market";
  const isB2C = business.businessModel === "B2C";

  const missing: string[] = [];
  if (!business.website) missing.push("Company website");
  if (!business.averageDealSize) missing.push("Average deal size / ACV");
  if (!business.existingCustomers) missing.push("Examples of existing customers");
  if (!business.competitors) missing.push("Main competitors");
  if (industries.length === 0) missing.push("Industries you serve");

  return {
    business_summary:
      `${business.businessName} is a ${business.businessModel || "B2B"} ` +
      `${business.businessType || "business"} focused on ${geography}.`,
    offering: business.solution || "Not described yet.",
    problems_solved: business.problem ? [business.problem] : [],
    customer_categories: isB2C
      ? ["Individual consumers", "Households"]
      : ["Small and medium businesses", "Mid-market companies"],
    industries: industries.length > 0 ? industries : ["General B2B"],
    buyer_personas: isB2C
      ? ["Primary consumer", "Household decision-maker"]
      : ["Founder / CEO", "Head of Operations", "Head of Growth"],
    buying_signals: [
      "Hiring for roles related to the problem",
      "Recent funding or expansion",
      "Using a competitor or manual workaround",
    ],
    assumptions: [
      "This is demo output generated without AI.",
      "Buyer personas are typical defaults for this business model.",
    ],
    missing_information: missing,
    confidence_score: 40,
    confidence_reason:
      "Demo analysis built from your form inputs only. Connect the AI API for a real analysis.",
  };
}
