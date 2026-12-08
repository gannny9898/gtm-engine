// Scores how well a prospect matches an ICP (0-100) and explains why.
// Rule-based on purpose: every point can be explained to the user.
import type { IcpTarget } from "../_shared/schemas.ts";
import type { ProspectCandidate } from "./providers/types.ts";

// "50–200 employees" -> { min: 50, max: 200 }
export function parseSizeRange(companySize: string): { min: number; max: number } | null {
  const numbers = companySize.replace(/,/g, "").match(/\d+/g)?.map(Number) ?? [];
  if (numbers.length === 0) return null;
  return { min: numbers[0], max: numbers[1] ?? numbers[0] };
}

function includesIgnoreCase(text: string, options: string[]): string | undefined {
  const lower = text.toLowerCase();
  return options.find((option) => {
    const value = option.toLowerCase();
    return lower.includes(value) || value.includes(lower);
  });
}

function sharesAWord(a: string, b: string): boolean {
  const words = (value: string) =>
    value.toLowerCase().split(/[^a-z]+/).filter((word) => word.length > 2);
  const wordsA = words(a);
  return words(b).some((word) => wordsA.includes(word));
}

export function scoreProspect(
  icp: IcpTarget,
  candidate: ProspectCandidate,
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  // Industry (35 points)
  const industryMatch = includesIgnoreCase(candidate.industry, icp.industry);
  if (industryMatch) {
    score += 35;
    reasons.push(`Industry matches the ICP (${industryMatch})`);
  } else {
    score += 10;
    reasons.push(`Industry (${candidate.industry}) is outside the ICP's core industries`);
  }

  // Geography (25 points)
  const isGlobal = icp.geography.some((geo) => /global|worldwide/i.test(geo));
  const geoMatch = includesIgnoreCase(candidate.location, icp.geography);
  if (geoMatch || isGlobal) {
    score += 25;
    reasons.push(`Located in a target geography (${candidate.location})`);
  } else {
    score += 5;
    reasons.push(`Location (${candidate.location}) is outside the target geography`);
  }

  // Buyer persona (25 points)
  const personaMatch = icp.buyerPersonas.find((persona) =>
    sharesAWord(persona, candidate.jobTitle)
  );
  if (personaMatch) {
    score += 25;
    reasons.push(`Contact's role matches the buyer persona (${personaMatch})`);
  } else {
    score += 10;
    reasons.push("Contact may influence the decision but is not a listed persona");
  }

  // Company size (15 points)
  const range = parseSizeRange(icp.companySize);
  if (candidate.employeeCount === null || !range) {
    score += 5;
    reasons.push("Company size could not be verified");
  } else if (candidate.employeeCount >= range.min && candidate.employeeCount <= range.max) {
    score += 15;
    reasons.push(`Company size (${candidate.employeeCount} employees) fits ${icp.companySize}`);
  } else {
    score += 3;
    reasons.push(`Company size (${candidate.employeeCount} employees) is outside ${icp.companySize}`);
  }

  return { score: Math.min(100, score), reasons };
}
