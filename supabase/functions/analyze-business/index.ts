// analyze-business
// Input:  business form fields (see businessInputSchema)
// Output: { analysis, isDemo, notice }
import { requireUser } from "../_shared/auth.ts";
import { HttpError, jsonResponse, readJsonBody, serve } from "../_shared/http.ts";
import { callOpenAIJson } from "../_shared/openai.ts";
import { analysisSchema, businessInputSchema } from "../_shared/schemas.ts";
import { buildDemoAnalysis } from "./demo.ts";

const SYSTEM_PROMPT = `You are a B2B go-to-market strategist.
Analyse the business described by the user and reply with JSON only, using exactly these keys:
{
  "business_summary": string,
  "offering": string,
  "problems_solved": string[],
  "customer_categories": string[],
  "industries": string[],
  "buyer_personas": string[],
  "buying_signals": string[],
  "assumptions": string[],
  "missing_information": string[],
  "confidence_score": number (0-100),
  "confidence_reason": string
}
Keep each list to at most 6 short items. Be specific to this business.
Do not invent facts. Clearly distinguish evidence from assumptions.
Explain why each suggested customer category could need this business's solution.`;

serve(async (req) => {
  await requireUser(req);

  const parsed = businessInputSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) {
    throw new HttpError(parsed.error.issues[0]?.message ?? "Invalid business.", 400);
  }
  const business = parsed.data;

  try {
    const aiReply = await callOpenAIJson(SYSTEM_PROMPT, JSON.stringify(business));
    const analysis = analysisSchema.parse(aiReply);
    return jsonResponse({ analysis, isDemo: false, notice: null });
  } catch (error) {
    // AI unavailable or returned bad data: fall back to a labelled demo.
    console.error("AI analysis failed, using demo fallback:", error);
    return jsonResponse({
      analysis: buildDemoAnalysis(business),
      isDemo: true,
      notice: "The AI service is unavailable, so this is a demo analysis built from your inputs.",
    });
  }
});
