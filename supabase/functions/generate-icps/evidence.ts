// Keeps hypotheses and evidence apart, whatever the model claims.
//
// - Evidence must point at a business-form field that the user actually
//   filled in (or at the business analysis). Anything else is an assumption.
// - A buying signal is "verified" only when it comes from something the
//   user wrote. Everything else is a "potential" signal to look for.
// - A pain point is "stated" only when it matches the problem the user described.
import {
  type BuyingSignal,
  type EvidenceItem,
  type EvidenceSource,
  INPUT_FIELDS,
  type InputField,
  type PainPoint,
  type SegmentOrigin,
} from "../_shared/icpTypes.ts";
import { dice, tokenize } from "./similarity.ts";

export type BusinessFields = Record<InputField, string>;

export const SOURCE_LABELS: Record<EvidenceSource, string> = {
  problem: "Problem you solve",
  solution: "Your solution",
  industries: "Industries you entered",
  existingCustomers: "Your existing customers",
  competitors: "Competitors you listed",
  targetGeography: "Your target geography",
  businessModel: "Your business model",
  averageDealSize: "Your average deal size",
  businessType: "Your business type",
  website: "Your website",
  analysis: "AI business analysis",
  inference: "Model inference",
  user: "Edited by you",
};

function isInputField(source: string): source is InputField {
  return (INPUT_FIELDS as readonly string[]).includes(source);
}

export function hasInput(business: BusinessFields, source: EvidenceSource): boolean {
  return isInputField(source) && business[source].trim().length > 0;
}

export function normalizeSource(value: string): EvidenceSource {
  if (isInputField(value)) return value;
  if (value === "analysis" || value === "user") return value;
  return "inference";
}

export function sanitizeEvidence(
  items: EvidenceItem[],
  business: BusinessFields,
): { evidence: EvidenceItem[]; demoted: string[] } {
  const evidence: EvidenceItem[] = [];
  const demoted: string[] = [];

  for (const item of items) {
    if (!item.text.trim()) continue;
    if (hasInput(business, item.source) || item.source === "analysis") {
      evidence.push(item);
    } else {
      demoted.push(`Unverified: ${item.text}`);
    }
  }
  return { evidence, demoted };
}

export function sanitizeSignals(signals: BuyingSignal[], business: BusinessFields): BuyingSignal[] {
  return signals
    .filter((signal) => signal.text.trim())
    .map((signal) =>
      signal.type === "verified" && !hasInput(business, signal.source)
        ? { ...signal, type: "potential" as const, source: "inference" as const }
        : { ...signal, type: signal.type === "user" ? ("potential" as const) : signal.type },
    );
}

// A pain is "stated" only if most of its words appear in the problem the
// user described; the model's claim alone is not enough.
const STATED_PAIN_OVERLAP = 0.5;

export function matchesStatedProblem(pain: string, problem: string): boolean {
  const painTokens = tokenize(pain);
  if (painTokens.size === 0) return false;
  const problemTokens = tokenize(problem);
  const shared = [...painTokens].filter((token) => problemTokens.has(token)).length;
  return shared / painTokens.size >= STATED_PAIN_OVERLAP;
}

export function sanitizePainPoints(pains: PainPoint[], business: BusinessFields): PainPoint[] {
  const cleaned = pains
    .filter((pain) => pain.text.trim())
    .map((pain) => ({
      ...pain,
      basis: pain.basis === "stated" && matchesStatedProblem(pain.text, business.problem)
        ? ("stated" as const)
        : ("inferred" as const),
    }));

  // Primary pains first; make sure there is at least one.
  cleaned.sort((a, b) => Number(b.priority === "primary") - Number(a.priority === "primary"));
  if (cleaned.length > 0 && cleaned[0].priority !== "primary") {
    cleaned[0] = { ...cleaned[0], priority: "primary" };
  }
  return cleaned;
}

// Decides the segment's origin from the user's inputs, not the model's claim.
export function resolveOrigin(
  segmentIndustry: string,
  claimed: SegmentOrigin,
  business: BusinessFields,
): SegmentOrigin {
  const segmentTokens = tokenize(segmentIndustry);
  const userIndustries = business.industries
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

  const matchesStatedIndustry = userIndustries.some((industry) => {
    const tokens = tokenize(industry);
    const similarity = dice(tokens, segmentTokens) ?? 0;
    const contained = [...tokens].every((token) => segmentTokens.has(token));
    return similarity >= 0.5 || (tokens.size > 0 && contained);
  });

  if (matchesStatedIndustry) return "stated";
  if (claimed === "existing_customer" && business.existingCustomers.trim()) return "existing_customer";
  return "adjacent";
}
