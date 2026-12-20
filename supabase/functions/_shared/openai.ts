// Calls the OpenAI Chat Completions API and returns the parsed JSON reply.
// The API key is a Supabase secret (OPENAI_API_KEY) and never reaches
// the browser.

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = "gpt-4.1-mini";
const TIMEOUT_MS = 45_000;

export interface OpenAICallOptions {
  temperature?: number;
  timeoutMs?: number;
}

export async function callOpenAIJson(
  systemPrompt: string,
  userPrompt: string,
  options: OpenAICallOptions = {},
): Promise<unknown> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_MODEL") ?? DEFAULT_MODEL,
      temperature: options.temperature ?? 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      `OpenAI request failed (${response.status}): ${details.slice(0, 300)}`,
    );
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error("OpenAI returned an empty response.");
  }

  return JSON.parse(content);
}
