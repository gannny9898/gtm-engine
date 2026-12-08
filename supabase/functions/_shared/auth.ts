import { HttpError } from "./http.ts";

// Makes sure the caller is a signed-in Supabase user (anonymous users count).
// This stops strangers from calling our functions and spending AI credits.
export async function requireUser(req: Request): Promise<{ id: string }> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!token) {
    throw new HttpError("You must be signed in.", 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const apiKey = getPublicApiKey();

  if (!supabaseUrl || !apiKey) {
    throw new Error("SUPABASE_URL or a public API key is not available.");
  }

  // Ask Supabase Auth who this token belongs to.
  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: apiKey },
  });

  if (!response.ok) {
    throw new HttpError("Your session is invalid or has expired.", 401);
  }

  const user = await response.json();
  return { id: user.id };
}

// Supabase provides the public key automatically. Newer projects expose
// SUPABASE_PUBLISHABLE_KEYS (JSON), older ones SUPABASE_ANON_KEY.
function getPublicApiKey(): string | undefined {
  const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (publishableKeys) {
    try {
      const keys = JSON.parse(publishableKeys) as Record<string, string>;
      const firstKey = Object.values(keys)[0];
      if (firstKey) return firstKey;
    } catch {
      // Fall through to the legacy key.
    }
  }
  return Deno.env.get("SUPABASE_ANON_KEY");
}
