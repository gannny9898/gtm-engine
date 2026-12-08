// generate-icps
// Input:  { business, analysis }
// Output: { icps, isDemo, notice }
import { z } from "npm:zod@4.6.7";
import { requireUser } from "../_shared/auth.ts";
import { HttpError, jsonResponse, readJsonBody, serve } from "../_shared/http.ts";
import { callOpenAIJson } from "../_shared/openai.ts";
import { analysisSchema, businessInputSchema, icpListSchema } from "../_shared/schemas.ts";
import { buildDemoIcps } from "./demo.ts";

const requestSchema = z.object({
  business: businessInputSchema,
  analysis: analysisSchema,
});

const SYSTEM_PROMPT = `You are a B2B go-to-market strategist.
Using the business and its analysis, propose 3 to 5 distinct Ideal Customer Profile (ICP) hypotheses.
Reply with JSON only in this shape:
{
  "icps": [
    {
      "name": string,
      "description": string,
      "industry": string[],
      "companySize": string (e.g. "50–200 employees"),
      "geography": string[],
      "buyerPersonas": string[] (job titles),
      "painPoints": string[],
      "buyingSignals": string[],
      "budgetPotential": "Low" | "Low to Medium" | "Medium" | "Medium to High" | "High",
      "confidenceScore": number (0-100),
      "reasoning": string,
      "evidence": string[] (facts from the input that support this ICP),
      "assumptions": string[] (things that still need validating)
    }
  ]
}
Keep lists to at most 5 short items.`;

serve(async (req) => {
  await requireUser(req);

  const parsed = requestSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) {
    throw new HttpError("Request must include a valid business and analysis.", 400);
  }
  const { business, analysis } = parsed.data;

  try {
    const aiReply = await callOpenAIJson(
      SYSTEM_PROMPT,
      JSON.stringify({ business, analysis }),
    );
    const { icps } = icpListSchema.parse(aiReply);
    return jsonResponse({ icps, isDemo: false, notice: null });
  } catch (error) {
    console.error("AI ICP generation failed, using demo fallback:", error);
    return jsonResponse({
      icps: buildDemoIcps(business, analysis),
      isDemo: true,
      notice: "The AI service is unavailable, so these are demo ICPs built from your business details.",
    });
  }
});
