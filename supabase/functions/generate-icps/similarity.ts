// Near-duplicate detection for customer segments.
//
// Two segments are compared on what makes a segment different: industry,
// use case, buyer, pain, purchasing behaviour and business model.
// Company size, revenue and geography are deliberately NOT compared, so a
// "small" and an "enterprise" version of the same segment count as duplicates.

export interface SegmentSignature {
  industry: string;
  useCase: string;
  buyer: string;
  pain: string;
  purchasing: string;
  businessModel: string;
}

type Dimension = keyof SegmentSignature;

const DIMENSION_WEIGHTS: Record<Dimension, number> = {
  industry: 0.3,
  useCase: 0.25,
  buyer: 0.15,
  pain: 0.12,
  purchasing: 0.1,
  businessModel: 0.08,
};

const DIMENSION_LABELS: Record<Dimension, string> = {
  industry: "industry",
  useCase: "use case",
  buyer: "buyer",
  pain: "pain points",
  purchasing: "purchasing behaviour",
  businessModel: "business model",
};

// Overall similarity at or above this is a near-duplicate.
export const DUPLICATE_THRESHOLD = 0.5;

// Generic words that say nothing about the segment, including size words.
const STOP_WORDS = new Set([
  "a", "an", "and", "or", "the", "of", "for", "with", "to", "in", "on", "at", "by", "from",
  "that", "who", "which", "their", "them", "they", "its", "into", "via", "per", "as", "is", "are",
  "company", "business", "organisation", "organization", "firm", "enterprise", "segment",
  "small", "medium", "large", "mid", "midsize", "sized", "size", "market", "smb", "sme",
  "level", "scale", "local", "regional", "national", "global", "independent", "other", "etc",
  "need", "needing", "looking", "want", "type",
]);

// Light stemming so that, e.g., "manufacturer" / "manufacturing" and
// "distributor" / "distribution" compare as the same word, while
// "hospital" and "hospitality" stay different.
const SUFFIXES = ["ation", "ing", "ion", "er", "or"];
const MIN_STEM = 5;

function stem(word: string): string {
  let result = word;
  if (result.length > 4 && result.endsWith("ies")) result = result.slice(0, -3) + "y";
  else if (result.length > 4 && /(ch|sh|ss|x)es$/.test(result)) result = result.slice(0, -2);
  else if (result.length > 3 && result.endsWith("s") && !result.endsWith("ss")) result = result.slice(0, -1);

  for (const suffix of SUFFIXES) {
    if (result.endsWith(suffix) && result.length - suffix.length >= MIN_STEM) {
      return result.slice(0, -suffix.length);
    }
  }
  return result;
}

export function tokenize(value: string): Set<string> {
  const tokens = value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1)
    .map(stem)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
  return new Set(tokens);
}

// Dice coefficient: 2·|A∩B| / (|A|+|B|). Null when either side is empty,
// so missing information neither proves nor disproves similarity.
export function dice(a: Set<string>, b: Set<string>): number | null {
  if (a.size === 0 || b.size === 0) return null;
  let shared = 0;
  for (const token of a) if (b.has(token)) shared++;
  return (2 * shared) / (a.size + b.size);
}

export interface SimilarityResult {
  score: number;
  isDuplicate: boolean;
  // Dimensions that overlap strongly.
  overlapping: string[];
}

export function compareSegments(a: SegmentSignature, b: SegmentSignature): SimilarityResult {
  let weighted = 0;
  let usedWeight = 0;
  const perDimension: Partial<Record<Dimension, number>> = {};

  for (const dimension of Object.keys(DIMENSION_WEIGHTS) as Dimension[]) {
    const similarity = dice(tokenize(a[dimension]), tokenize(b[dimension]));
    if (similarity === null) continue;
    perDimension[dimension] = similarity;
    weighted += similarity * DIMENSION_WEIGHTS[dimension];
    usedWeight += DIMENSION_WEIGHTS[dimension];
  }

  const score = usedWeight > 0 ? weighted / usedWeight : 0;
  const overlapping = (Object.keys(perDimension) as Dimension[])
    .filter((dimension) => (perDimension[dimension] ?? 0) >= 0.5)
    .map((dimension) => DIMENSION_LABELS[dimension]);

  // Same industry AND same use case is a duplicate whatever else differs.
  const sameIndustryAndUseCase =
    (perDimension.industry ?? 0) >= 0.6 && (perDimension.useCase ?? 0) >= 0.5;

  return {
    score: Math.round(score * 100) / 100,
    isDuplicate: score >= DUPLICATE_THRESHOLD || sameIndustryAndUseCase,
    overlapping,
  };
}

// Keeps items in order, skipping any that is a near-duplicate of one
// already kept. Pass items sorted best-first.
export function selectDistinct<T>(
  items: T[],
  signatureOf: (item: T) => SegmentSignature,
  nameOf: (item: T) => string,
  max: number,
): { kept: T[]; rejected: { item: T; reason: string }[] } {
  const kept: T[] = [];
  const rejected: { item: T; reason: string }[] = [];

  for (const item of items) {
    const duplicateOf = kept
      .map((other) => ({ other, result: compareSegments(signatureOf(item), signatureOf(other)) }))
      .find(({ result }) => result.isDuplicate);

    if (duplicateOf) {
      const overlap = duplicateOf.result.overlapping.join(", ") || "overall profile";
      rejected.push({
        item,
        reason: `Near-duplicate of “${nameOf(duplicateOf.other)}” (same ${overlap}).`,
      });
    } else if (kept.length >= max) {
      rejected.push({ item, reason: `Ranked below the top ${max} distinct segments.` });
    } else {
      kept.push(item);
    }
  }

  return { kept, rejected };
}
