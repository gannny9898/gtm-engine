// Small helpers shared by every Edge Function.

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

// Thrown when the request itself is bad (wrong body, not signed in, ...).
export class HttpError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function readJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError("Request body must be valid JSON.", 400);
  }
}

// Wraps a handler with CORS, method checks and error handling.
export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }
    if (req.method !== "POST") {
      return errorResponse("Method not allowed.", 405);
    }

    try {
      return await handler(req);
    } catch (error) {
      if (error instanceof HttpError) {
        return errorResponse(error.message, error.status);
      }
      console.error("Unexpected error:", error);
      return errorResponse("Unexpected server error.", 500);
    }
  });
}
