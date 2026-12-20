// Turns a segment profile (from the model or the demo builder) into the
// final ICP: applies the evidence rules, scores it and fills the flat
// fields that the existing columns, edit form and prospect finder use.
import type {
  CriterionKey,
  IcpDraft,
  Persona,
  SegmentOrigin,
} from "../_shared/icpTypes.ts";
import {
  type BusinessFields,
  normalizeSource,
  resolveOrigin,
  sanitizeEvidence,
  sanitizePainPoints,
  sanitizeSignals,
  SOURCE_LABELS,
} from "./evidence.ts";
import {
  computeConfidence,
  computeFitScore,
  DEFAULT_WEIGHTS,
  type Rating,
  SCORING_CRITERIA,
  type ScoringWeights,
} from "./scoring.ts";
import type { SegmentSignature } from "./similarity.ts";

// The most ICPs returned for one business.
export const MAX_ICPS = 5;

export interface ProfileInput {
  name: string;
  summary: string;
  industry: string;
  subIndustry: string;
  businessModel: string;
  companySize: string;
  revenueRange: string;
  geography: string[];
  marketMaturity: string;
  operationalComplexity: string;
  technologyMaturity: string;
  useCases: string[];
  buyerPersonas: Persona[];
  decisionProcess: string;
  painPoints: {
    text: string;
    priority: "primary" | "secondary";
    basis: "stated" | "inferred";
    urgency: "high" | "medium" | "low" | "unknown";
  }[];
  existingAlternatives: string[];
  purchasingBehaviour: { pattern: string; frequency: string; salesCycle: string };
  triggerEvents: string[];
  buyingSignals: { text: string; type: "potential" | "verified"; source: string }[];
  whyTheyNeedIt: string;
  whyWeCanServe: string;
  fitMechanism: string;
  differentiator: string;
  dealValue: { range: string; basis: string };
  ratings: Record<CriterionKey, Rating>;
  evidence: { text: string; source: string }[];
  assumptions: string[];
  confidenceReasoning: string;
}

export interface AssembleContext {
  business: BusinessFields;
  missingInformationCount: number;
  weights?: ScoringWeights;
  isDemo: boolean;
  // The origin the model (or demo builder) claimed. For AI output it is
  // checked against the user's inputs; demo output passes it through.
  claimedOrigin: SegmentOrigin;
  fallbackGeography: string[];
}

export function assembleIcp(profile: ProfileInput, context: AssembleContext): IcpDraft {
  const { business } = context;

  const { evidence, demoted } = sanitizeEvidence(
    profile.evidence.map((item) => ({ text: item.text, source: normalizeSource(item.source) })),
    business,
  );
  const assumptions = unique([...profile.assumptions, ...demoted]).slice(0, 8);

  const buyingSignals = sanitizeSignals(
    profile.buyingSignals.map((signal) => ({ ...signal, source: normalizeSource(signal.source) })),
    business,
  );
  const painPoints = sanitizePainPoints(profile.painPoints, business);

  const origin = context.isDemo
    ? context.claimedOrigin
    : resolveOrigin(`${profile.industry} ${profile.subIndustry}`, context.claimedOrigin, business);

  // No existing customers means similarity cannot be judged.
  const ratings = { ...profile.ratings };
  if (!business.existingCustomers.trim()) {
    ratings.existingCustomerSimilarity = {
      score: null,
      rationale: "No existing customers were provided, so similarity cannot be judged.",
    };
  }

  const fit = computeFitScore(ratings, context.weights ?? DEFAULT_WEIGHTS);
  const unratedCriteria = SCORING_CRITERIA.filter(({ key }) => ratings[key]?.score == null).length;

  const confidence = computeConfidence({
    origin,
    evidence,
    assumptions,
    painPoints,
    missingInformationCount: context.missingInformationCount,
    // Unrated criteria only lower confidence when the segment was scored.
    unratedCriteria: fit.fitScore === null ? 0 : unratedCriteria,
    isDemo: context.isDemo,
  });
  confidence.reasoning = profile.confidenceReasoning;

  const geography = profile.geography.length > 0 ? profile.geography : context.fallbackGeography;

  return {
    name: profile.name,
    description: profile.summary,
    industry: unique([profile.industry, profile.subIndustry].filter(Boolean)),
    companySize: profile.companySize,
    geography,
    buyerPersonas: profile.buyerPersonas.map((persona) => persona.title),
    painPoints: painPoints.map((pain) => pain.text),
    buyingSignals: buyingSignals.map((signal) => signal.text),
    budgetPotential: profile.dealValue.range,
    confidenceScore: confidence.score,
    reasoning: profile.whyTheyNeedIt,
    evidence: evidence.map((item) => `${item.text} (${SOURCE_LABELS[item.source]})`),
    assumptions,
    fitScore: fit.fitScore,
    confidenceLevel: confidence.level,
    details: {
      version: 2,
      origin,
      subIndustry: profile.subIndustry,
      businessModel: profile.businessModel,
      revenueRange: profile.revenueRange,
      marketMaturity: profile.marketMaturity,
      operationalComplexity: profile.operationalComplexity,
      technologyMaturity: profile.technologyMaturity,
      useCases: profile.useCases,
      personas: profile.buyerPersonas,
      decisionProcess: profile.decisionProcess,
      painPoints,
      existingAlternatives: profile.existingAlternatives,
      purchasingBehaviour: profile.purchasingBehaviour,
      triggerEvents: profile.triggerEvents,
      buyingSignals,
      whyTheyNeedIt: profile.whyTheyNeedIt,
      whyWeCanServe: profile.whyWeCanServe,
      fitMechanism: profile.fitMechanism,
      differentiator: profile.differentiator,
      dealValue: profile.dealValue,
      evidence,
      scoreBreakdown: fit.breakdown,
      scoreNote: fit.note,
      confidence,
    },
  };
}

// What the duplicate check compares. Size, revenue and geography are left out.
export function icpSignature(icp: IcpDraft): SegmentSignature {
  const { details } = icp;
  return {
    industry: icp.industry.join(" "),
    useCase: details.useCases.join(" "),
    buyer: details.personas.map((persona) => persona.title).join(" "),
    pain: details.painPoints
      .filter((pain) => pain.priority === "primary")
      .map((pain) => pain.text)
      .join(" "),
    purchasing: `${details.purchasingBehaviour.pattern} ${details.purchasingBehaviour.frequency}`,
    businessModel: details.businessModel,
  };
}

// Best first: fit score (unscored last), then confidence.
export function compareIcps(a: IcpDraft, b: IcpDraft): number {
  return (b.fitScore ?? -1) - (a.fitScore ?? -1) || b.confidenceScore - a.confidenceScore;
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
