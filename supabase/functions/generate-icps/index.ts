// generate-icps
// Input:  { business, analysis }
// Output: { icps, isDemo, notice, summary }
//
// Runs the two-stage ICP pipeline (see pipeline.ts). If the AI service
// fails, returns clearly labelled demo ICPs built only from the inputs.
import { z } from "npm:zod@4.6.7";
import { requireUser } from "../_shared/auth.ts";
import { HttpError, jsonResponse, readJsonBody, serve } from "../_shared/http.ts";
import { callOpenAIJson } from "../_shared/openai.ts";
import { analysisSchema, businessInputSchema } from "../_shared/schemas.ts";
import { buildDemoIcps } from "./demo.ts";
import { runIcpPipeline } from "./pipeline.ts";
import { loadWeights } from "./scoring.ts";

const requestSchema = z.object({
  business: businessInputSchema,
  analysis: analysisSchema,
});

serve(async (req) => {
  await requireUser(req);

  const parsed = requestSchema.safeParse(await readJsonBody(req));
  if (!parsed.success) {
    throw new HttpError("Request must include a valid business and analysis.", 400);
  }
  const { business, analysis } = parsed.data;
  const weights = loadWeights(Deno.env.get("ICP_SCORING_WEIGHTS"));

  try {
    const { icps, summary } = await runIcpPipeline(business, analysis, callOpenAIJson, weights);
    return jsonResponse({ icps, isDemo: false, notice: null, summary });
  } catch (error) {
    console.error("AI ICP generation failed, using demo fallback:", error);
    const icps = buildDemoIcps(business, analysis);
    return jsonResponse({
      icps,
      isDemo: true,
      notice:
        "The AI service is unavailable, so these are demo ICPs built only from your inputs. " +
        "They are not market research and have not been scored.",
      summary: {
        method: "demo",
        candidatesConsidered: icps.length,
        rejected: [],
        problemCore: "",
      },
    });
  }
});
