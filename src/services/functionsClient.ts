
import { FunctionsHttpError } from "@supabase/supabase-js";
import type { z } from "zod";
import { supabase } from "../supabaseClient";

// Calls a Supabase Edge Function and validates the response.
// Throws a readable Error if the call fails or the data is invalid.
export async function callFunction<T>(
  functionName: string,
  body: Record<string, unknown>,
  responseSchema: z.ZodType<T>
): Promise<T> {
  const { data, error } = await supabase.functions.invoke(functionName, {
    body,
  });

  if (error) {
    let message = error.message;

    // The function sent back { error: "..." } - show that message instead.
    if (error instanceof FunctionsHttpError) {
      const errorBody = await error.context.json().catch(() => null);
      if (errorBody?.error) message = errorBody.error;
    }

    throw new Error(`${functionName} failed: ${message}`);
  }

  const parsed = responseSchema.safeParse(data);
  if (!parsed.success) {
    console.error(`${functionName} returned invalid data:`, parsed.error);
    throw new Error(`${functionName} returned data in an unexpected format.`);
  }

  return parsed.data;
}
