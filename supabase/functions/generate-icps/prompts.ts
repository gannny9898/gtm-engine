// Prompts for the two-stage ICP pipeline.
// They describe a method, not examples: no industries or segments are
// named here, so nothing nudges the model towards a fixed set of answers.
import { INPUT_FIELDS } from "../_shared/icpTypes.ts";
import { SCORING_CRITERIA } from "./scoring.ts";

const SOURCES = [...INPUT_FIELDS, "analysis", "inference"].map((s) => `"${s}"`).join(" | ");

const EVIDENCE_RULES = `Evidence rules (strict):
- The input has two parts: "business" (what the user typed) and "analysis" (an earlier AI analysis, which is itself a hypothesis).
- Never claim that any real company is hiring, expanding, funded, switching vendors or showing purchase intent. You have no data about specific companies.
- Do not invent customers, numbers, market sizes or statistics. Give estimates only as ranges and say what they are based on.
- If an input field is empty, treat that information as unknown.`;

// ---------------------------------------------------------------------
// Stage 1: divergent discovery of candidate segments.
// ---------------------------------------------------------------------
export const DISCOVERY_PROMPT = `You are a senior B2B go-to-market strategist running ICP (Ideal Customer Profile) discovery.

Work through these steps in order.

STEP 1 - Problem core.
Restate what the business does in industry-neutral terms:
- jobToBeDone: the job the customer hires this offering to do.
- outcome: the result the buyer is really paying for.
- deliveryConstraints: limits on who can be served (location, logistics, volume, regulation, price point, delivery model, language, integrations), inferred from the input.
- poorFit: kinds of customers who would NOT be a good fit, and why.

STEP 2 - Who has this problem.
List every kind of organisation that experiences this problem core, INCLUDING industries the user did not enter.
For every industry the user did not enter, you must be able to name the concrete operational mechanism that creates the problem there (what they do day to day that causes the need).
If you cannot name a concrete mechanism, leave the industry out. Never add an industry only to make the list look varied.
Respect the delivery constraints: drop any organisation the business could not realistically serve.

STEP 3 - Candidate segments.
Propose 6 to 8 candidate segments. Define each one by combining these dimensions:
industry and sub-industry, business model, primary use case, decision-maker, purchasing behaviour (how and how often they buy), and the primary pain or trigger.
Also consider operational complexity, technology maturity, market maturity, purchasing capacity, the alternatives they use today, and similarity to the user's existing customers.

Distinctness rules:
- Every candidate must differ from every other candidate in at least TWO of: industry/sub-industry, primary use case, business model, decision-maker, purchasing behaviour, primary pain.
- Company size, revenue or geography alone NEVER makes two segments different. Do not create "small", "mid-market" and "enterprise" versions of the same segment.
- Include the industries the user entered when they fit, and include adjacent industries only where STEP 2 found a concrete mechanism.

For each candidate give:
- origin: "stated" (an industry or category the user entered), "existing_customer" (resembles the user's existing customers) or "adjacent" (a different industry with the same problem).
- fitMechanism: one sentence naming the concrete reason this segment has the problem. This is required for "adjacent".
- preliminaryFit: 1-5, how strong the problem-solution fit looks.

${EVIDENCE_RULES}

Reply with JSON only:
{
  "problemCore": { "jobToBeDone": string, "outcome": string, "deliveryConstraints": string[], "poorFit": string[] },
  "candidates": [
    {
      "id": "c1",
      "name": string (short segment name),
      "industry": string,
      "subIndustry": string,
      "businessModel": string (how the customer's business makes money or operates),
      "primaryUseCase": string (what they would use the offering for),
      "decisionMaker": string (job title),
      "purchasingBehaviour": string,
      "primaryPain": string,
      "origin": "stated" | "existing_customer" | "adjacent",
      "fitMechanism": string,
      "preliminaryFit": number
    }
  ]
}`;

// ---------------------------------------------------------------------
// Stage 2: convergent profiling and rating of the selected segments.
// ---------------------------------------------------------------------
const criteriaList = SCORING_CRITERIA.map(
  ({ key, question }) => `- ${key}: ${question}`,
).join("\n");

export const PROFILE_PROMPT = `You are a senior B2B go-to-market strategist.
The input contains a business, its analysis, the problem core of the offering, and a list of pre-selected candidate segments ("segments").
Write a full Ideal Customer Profile for EACH segment, in the same order, keeping its candidateId.

Keep each profile specific to its segment. Two profiles must not share the same list of pain points, buyer personas or buying signals. If two segments turn out to be the same customer in practice, profile both anyway and say so in "differentiator"; duplicates are removed later.

Field guidance:
- companySize: an employee range that is realistic for this segment.
- revenueRange: an annual revenue range where it helps qualify the segment; otherwise "".
- useCases: concrete ways this segment would use the offering.
- buyerPersonas: job titles, each with a role in the decision: "economic_buyer", "champion", "user", "influencer" or "gatekeeper".
- decisionProcess: who is involved and how the decision gets made.
- painPoints: 2 to 4 items. Mark the most important one or two "primary" and the rest "secondary". basis is "stated" only when the pain is the problem the user described in business.problem; otherwise "inferred". urgency is "high", "medium", "low" or "unknown".
- existingAlternatives: what this segment does today instead (competitors, in-house work, manual processes, doing nothing).
- purchasingBehaviour: pattern (one-off, recurring, contract, tender, ...), frequency, and salesCycle (typical length).
- triggerEvents: business events that would make this segment start looking for a solution. Describe them as events to watch for, not as things that have happened.
- buyingSignals: observable signals a seller could look for. type is "verified" ONLY if the signal comes directly from something the user wrote (give that field as source); otherwise type is "potential" and source is "inference".
- whyTheyNeedIt: why this segment needs the solution.
- whyWeCanServe: why THIS business, given what it offers and its constraints, can serve this segment. Be honest about gaps.
- fitMechanism: for adjacent industries, the concrete reason they have the problem.
- differentiator: what makes this segment different from the other segments in the list.
- dealValue: range is the likely deal or annual contract value; basis says what it is derived from (for example the user's average deal size, or an assumption).
- ratings: rate each criterion 1-5 with a one-sentence rationale. Use null when the input gives no basis to judge. existingCustomerSimilarity must be null when business.existingCustomers is empty.
${criteriaList}
- evidence: facts FROM THE INPUT that support this segment. source must be one of: ${SOURCES}. Quote or closely paraphrase the input. Use "inference" for anything that is your own reasoning; those items are treated as assumptions.
- assumptions: what still has to be validated before targeting this segment.
- confidenceReasoning: one or two sentences on how much of this profile rests on evidence versus assumption.

${EVIDENCE_RULES}

Keep every list to at most 4 short items. Reply with JSON only:
{
  "icps": [
    {
      "candidateId": string,
      "name": string,
      "summary": string,
      "industry": string,
      "subIndustry": string,
      "businessModel": string,
      "companySize": string,
      "revenueRange": string,
      "geography": string[],
      "marketMaturity": string,
      "operationalComplexity": string,
      "technologyMaturity": string,
      "useCases": string[],
      "buyerPersonas": [{ "title": string, "role": string }],
      "decisionProcess": string,
      "painPoints": [{ "text": string, "priority": "primary" | "secondary", "basis": "stated" | "inferred", "urgency": string }],
      "existingAlternatives": string[],
      "purchasingBehaviour": { "pattern": string, "frequency": string, "salesCycle": string },
      "triggerEvents": string[],
      "buyingSignals": [{ "text": string, "type": "potential" | "verified", "source": string }],
      "whyTheyNeedIt": string,
      "whyWeCanServe": string,
      "fitMechanism": string,
      "differentiator": string,
      "dealValue": { "range": string, "basis": string },
      "ratings": { "<criterion>": { "score": number | null, "rationale": string } },
      "evidence": [{ "text": string, "source": string }],
      "assumptions": string[],
      "confidenceReasoning": string
    }
  ]
}`;
