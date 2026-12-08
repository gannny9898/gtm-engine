// Demo provider: generates fictional companies that look like an ICP.
// All websites use the reserved example.com domain, so it is obvious
// these are not real companies.
import type { IcpTarget } from "../../_shared/schemas.ts";
import { hashString } from "../../_shared/text.ts";
import { parseSizeRange } from "../scoring.ts";
import type { ProspectCandidate, ProspectProvider } from "./types.ts";

const NAME_STARTS = ["Nimbus", "Vertex", "BrightPath", "Northwind", "Bluepeak", "Crestline", "Silverline", "Lumen", "Pinecrest", "Harbor", "Quanta", "Evergreen"];
const NAME_ENDS = ["Labs", "Systems", "Group", "Technologies", "Solutions", "Partners", "Works", "Digital"];
const FIRST_NAMES = ["Asha", "Daniel", "Meera", "Arjun", "Sofia", "Kabir", "Leah", "Rohan", "Nina", "Omar", "Ishaan", "Clara"];
const LAST_NAMES = ["Rao", "Patel", "Kim", "Fernandes", "Iyer", "Novak", "Shah", "Mendes", "Gupta", "Okafor"];
const CITIES: Record<string, string[]> = {
  india: ["Bengaluru", "Mumbai", "Pune", "Hyderabad"],
  "united states": ["Austin", "New York", "San Francisco", "Chicago"],
  usa: ["Austin", "New York", "San Francisco", "Chicago"],
  "united kingdom": ["London", "Manchester", "Bristol"],
  uk: ["London", "Manchester", "Bristol"],
  europe: ["Berlin", "Amsterdam", "Paris"],
};

function pick<T>(list: T[], seed: number): T {
  return list[seed % list.length];
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export const demoProvider: ProspectProvider = {
  name: "demo",

  isConfigured: () => true,

  findCandidates(icp: IcpTarget, limit: number): Promise<ProspectCandidate[]> {
    const industries = icp.industry.length > 0 ? icp.industry : ["General B2B"];
    const geographies = icp.geography.length > 0 ? icp.geography : ["Global"];
    const personas = icp.buyerPersonas.length > 0 ? icp.buyerPersonas : ["Founder"];
    const size = parseSizeRange(icp.companySize);

    const candidates = Array.from({ length: limit }, (_, index) => {
      const seed = hashString(`${icp.id}-${index}`);
      const companyName = `${pick(NAME_STARTS, seed)} ${pick(NAME_ENDS, seed >>> 4)}`;
      const slug = slugify(companyName);
      const firstName = pick(FIRST_NAMES, seed >>> 8);
      const lastName = pick(LAST_NAMES, seed >>> 12);
      const country = pick(geographies, index);
      const cities = CITIES[country.toLowerCase()];
      const location = cities ? `${pick(cities, seed >>> 16)}, ${country}` : country;

      // The last candidate is a weaker fit, so match scores differ.
      const isWeakFit = index === limit - 1 && limit > 1;
      const employeeCount = size
        ? isWeakFit
          ? size.max * 3
          : size.min + (seed % Math.max(1, size.max - size.min))
        : null;

      return {
        externalId: `demo-${seed.toString(16)}`,
        companyName,
        website: `https://${slug}.example.com`,
        industry: isWeakFit ? "Professional Services" : pick(industries, index),
        employeeCount,
        location,
        contactName: `${firstName} ${lastName}`,
        jobTitle: pick(personas, index),
        email: `${firstName.toLowerCase()}@${slug}.example.com`,
        linkedinUrl: null,
      };
    });

    return Promise.resolve(candidates);
  },
};
