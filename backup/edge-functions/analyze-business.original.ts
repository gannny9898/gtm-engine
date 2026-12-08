
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle browser preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const {
      businessName,
      businessType,
      problem,
      solution,
      targetGeography,
      businessModel,
      averageDealSize,
      industries,
      website,
      existingCustomers,
      competitors,
    } = await req.json();

    if (!businessName || !problem || !solution || !targetGeography) {
      return new Response(
        JSON.stringify({ error: "Missing required business information." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiApiKey) {
      throw new Error("OPENAI_API_KEY is not configured.");
    }

    const prompt = `
You are an experienced B2B and B2C Go-To-Market strategist.

Analyze the following business information.

Business Name: ${businessName}
Business Type: ${businessType}
Problem Solved: ${problem}
Solution: ${solution}
Target Geography: ${targetGeography}
Business Model: ${businessModel}
Average Deal Size: ${averageDealSize || "Not provided"}
Industries Served: ${industries || "Not provided"}
Website: ${website || "Not provided"}
Existing Customers: ${existingCustomers || "Not provided"}
Competitors: ${competitors || "Not provided"}

Return a structured business analysis with:

1. A concise business summary.
2. Core product or service offering.
3. Main customer problems addressed.
4. Potential customer categories.
5. Industries that may have this problem.
6. Likely buyer personas and job titles.
7. Potential buying signals.
8. Important assumptions and missing information.
9. Confidence level from 0 to 100, with an explanation.

Do not invent facts. Clearly distinguish evidence from assumptions.
Do not generate generic ICP lists. Explain why each suggested customer category
could need this business's solution.

Return valid JSON only, using these keys:
business_summary, offering, problems_solved, customer_categories,
industries, buyer_personas, buying_signals, assumptions,
missing_information, confidence_score, confidence_reason.
`;

    const openaiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          messages: [
            {
              role: "system",
              content: "You are a careful GTM strategist. Return valid JSON only.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.3,
        }),
      }
    );

    const result = await openaiResponse.json();

    if (!openaiResponse.ok) {
      console.error("OpenAI error:", result);
      return new Response(
        JSON.stringify({ error: "OpenAI request failed." }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const analysis = JSON.parse(result.choices[0].message.content);

    return new Response(JSON.stringify({ analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Function error:", error);

    return new Response(
      JSON.stringify({ error: "Business analysis failed." }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
