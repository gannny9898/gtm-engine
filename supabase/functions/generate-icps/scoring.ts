// Transparent ICP scoring.
//
// Fit score (0-100): how attractive the segment is. The model rates each
// criterion 1-5 with a rationale; this code turns the ratings into points
// with configurable weights, so every point can be traced.
//
// Confidence: how sure we are about the hypothesis. Computed here from the
// evidence behind it, never taken from the model.
import type {
  ConfidenceLevel,
  CriterionKey,
  EvidenceItem,
  IcpDetails,
  PainPoint,
  ScoreLine,
  SegmentOrigin,
} from "../_shared/icpTypes.ts";

export const SCORING_CRITERIA: { key: CriterionKey; label: string; question: string }[] = [
  {
    key: "problemSolutionFit",
    label: "Problem–solution fit",
    question: "Does this segment have the exact problem the offering solves, and does the offering solve it for them?",
  },
  {
    key: "useCaseRelevance",
    label: "Industry & use-case relevance",
    question: "How central is the use case to how this segment operates?",
  },
  {
    key: "purchasingCapacity",
    label: "Purchasing capacity",
    question: "Can this segment afford the likely deal value and buy at the volume the business sells?",
  },
  {
    key: "painIntensity",
    label: "Pain intensity & urgency",
    question: "How costly or urgent is the problem for them today?",
  },
  {
    key: "decisionMakerAccess",
    label: "Decision-maker accessibility",
    question: "How reachable is the person who decides, and how simple is the buying decision?",
  },
  {
    key: "geographicFeasibility",
    label: "Geographic feasibility",
    question: "Can the business serve this segment where it operates?",
  },
  {
    key: "existingCustomerSimilarity",
    label: "Existing customer similarity",
    question: "How closely does this segment resemble the customers the business already has?",
  },
];

export type ScoringWeights = Record<CriterionKey, number>;

// Relative weights. They do not have to add up to 100.
export const DEFAULT_WEIGHTS: ScoringWeights = {
  problemSolutionFit: 25,
  useCaseRelevance: 15,
  purchasingCapacity: 15,
  painIntensity: 15,
  decisionMakerAccess: 10,
  geographicFeasibility: 10,
  existingCustomerSimilarity: 10,
};

// Weights can be overridden without a code change, e.g.
//   supabase secrets set ICP_SCORING_WEIGHTS='{"painIntensity":25}'
// Unknown keys and invalid numbers are ignored.
export function loadWeights(json: string | undefined | null): ScoringWeights {
  const weights = { ...DEFAULT_WEIGHTS };
  if (!json) return weights;

  try {
    const overrides = JSON.parse(json) as Record<string, unknown>;
    for (const { key } of SCORING_CRITERIA) {
      const value = overrides[key];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
        weights[key] = value;
      }
    }
  } catch {
    console.warn("ICP_SCORING_WEIGHTS is not valid JSON; using default weights.");
  }
  return weights;
}

export interface Rating {
  score: number | null;
  rationale: string;
}

// At least this many criteria must be rated, including problem-solution
// fit, before a fit score is given.
const MIN_RATED = 4;
// A segment without real problem-solution fit cannot be rescued by budget.
const WEAK_FIT_RATING = 2;
const WEAK_FIT_CAP = 40;

export function computeFitScore(
  ratings: Partial<Record<CriterionKey, Rating>>,
  weights: ScoringWeights = DEFAULT_WEIGHTS,
): { fitScore: number | null; breakdown: ScoreLine[]; note: string } {
  const totalWeight = SCORING_CRITERIA.reduce((sum, { key }) => sum + weights[key], 0) || 1;
  const rated = SCORING_CRITERIA.filter(({ key }) => isRating(ratings[key]?.score));
  const ratedWeight = rated.reduce((sum, { key }) => sum + weights[key], 0);

  const breakdown: ScoreLine[] = SCORING_CRITERIA.map(({ key, label }) => {
    const rating = isRating(ratings[key]?.score) ? (ratings[key]!.score as number) : null;
    const share = ratedWeight > 0 && rating !== null ? weights[key] / ratedWeight : 0;
    return {
      criterion: key,
      label,
      weight: round1((weights[key] / totalWeight) * 100),
      rating,
      points: rating === null ? 0 : round1(share * ((rating - 1) / 4) * 100),
      rationale: ratings[key]?.rationale ?? "",
    };
  });

  const fitRating = ratings.problemSolutionFit?.score;
  if (rated.length < MIN_RATED || !isRating(fitRating) || ratedWeight === 0) {
    return {
      fitScore: null,
      breakdown,
      note: "Not scored: too few criteria could be rated from the available information.",
    };
  }

  let fitScore = Math.round(breakdown.reduce((sum, line) => sum + line.points, 0));
  const notes: string[] = [];

  const unrated = SCORING_CRITERIA.length - rated.length;
  if (unrated > 0) {
    notes.push(
      `${unrated} ${unrated === 1 ? "criterion was" : "criteria were"} not rated (no basis in the input); ` +
        "the remaining weights were rescaled.",
    );
  }
  if ((fitRating as number) <= WEAK_FIT_RATING && fitScore > WEAK_FIT_CAP) {
    fitScore = WEAK_FIT_CAP;
    notes.push(`Capped at ${WEAK_FIT_CAP} because problem–solution fit is weak.`);
  }

  return { fitScore, breakdown, note: notes.join(" ") };
}

export interface ConfidenceInput {
  origin: SegmentOrigin;
  evidence: EvidenceItem[];
  assumptions: string[];
  painPoints: PainPoint[];
  missingInformationCount: number;
  unratedCriteria: number;
  isDemo: boolean;
}

// Confidence never reaches 100: nothing here has been validated with
// real market data yet.
const MAX_CONFIDENCE = 90;
const MAX_DEMO_CONFIDENCE = 30;

export function computeConfidence(input: ConfidenceInput): IcpDetails["confidence"] {
  const factors: string[] = [];
  let score = 40;

  const fromInputs = input.evidence.filter(
    (item) => item.source !== "analysis" && item.source !== "inference" && item.source !== "user",
  ).length;
  const fromAnalysis = input.evidence.filter((item) => item.source === "analysis").length;

  if (fromInputs > 0) {
    const points = 6 * Math.min(fromInputs, 5);
    score += points;
    factors.push(`+${points}: ${fromInputs} evidence item(s) from your business details`);
  } else {
    factors.push("+0: no evidence taken directly from your business details");
  }
  if (fromAnalysis > 0) {
    const points = 2 * Math.min(fromAnalysis, 3);
    score += points;
    factors.push(`+${points}: ${fromAnalysis} supporting point(s) from the AI business analysis`);
  }

  if (input.origin === "existing_customer") {
    score += 15;
    factors.push("+15: resembles customers you already have");
  } else if (input.origin === "stated") {
    score += 12;
    factors.push("+12: an industry or category you entered");
  } else {
    factors.push("+0: adjacent industry proposed by the model (not in your inputs)");
  }

  if (input.painPoints.some((pain) => pain.basis === "stated")) {
    score += 5;
    factors.push("+5: the main pain matches the problem you described");
  }

  if (input.assumptions.length > 0) {
    const points = 3 * Math.min(input.assumptions.length, 6);
    score -= points;
    factors.push(`−${points}: ${input.assumptions.length} unvalidated assumption(s)`);
  }
  if (input.missingInformationCount > 0) {
    const points = 2 * Math.min(input.missingInformationCount, 5);
    score -= points;
    factors.push(`−${points}: information missing from the business profile`);
  }
  if (input.unratedCriteria > 0) {
    const points = 4 * input.unratedCriteria;
    score -= points;
    factors.push(`−${points}: ${input.unratedCriteria} scoring criteria could not be rated`);
  }

  const cap = input.isDemo ? MAX_DEMO_CONFIDENCE : MAX_CONFIDENCE;
  if (score > cap) {
    factors.push(
      input.isDemo
        ? `Capped at ${cap}: demo output generated without AI`
        : `Capped at ${cap}: not yet validated with market data`,
    );
  }
  score = Math.max(5, Math.min(cap, Math.round(score)));

  return { score, level: confidenceLevel(score), reasoning: "", factors };
}

export function confidenceLevel(score: number): ConfidenceLevel {
  if (score >= 65) return "High";
  if (score >= 40) return "Medium";
  return "Low";
}

function isRating(value: unknown): value is number {
  return typeof value === "number" && value >= 1 && value <= 5;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
