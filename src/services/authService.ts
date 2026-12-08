
import type { User } from "@supabase/supabase-js";
import { supabase } from "../supabaseClient";

// Makes sure this browser has a Supabase user.
// We use anonymous sign-in, so there is no login form, but every row in
// the database still belongs to a user and is protected by RLS.
// The session is stored in localStorage, so data survives a page refresh.
let signInPromise: Promise<User> | null = null;

export function ensureSignedIn(): Promise<User> {
  // Reuse the same promise so we never create two anonymous users at once
  // (React StrictMode runs effects twice in development).
  if (!signInPromise) {
    signInPromise = signIn().catch((error) => {
      signInPromise = null;
      throw error;
    });
  }
  return signInPromise;
}

async function signIn(): Promise<User> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData.session) {
    return sessionData.session.user;
  }

  const { data, error } = await supabase.auth.signInAnonymously();

  if (error || !data.user) {
    if (error?.message.toLowerCase().includes("anonymous")) {
      throw new Error(
        "Anonymous sign-ins are disabled. Enable them in Supabase Dashboard → Authentication → Sign In / Providers."
      );
    }
    throw new Error("Could not sign in: " + (error?.message ?? "unknown error"));
  }

  return data.user;
}

// Signs out of this browser's anonymous account. The data stays in the
// database but can no longer be reached from this browser.
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error("Could not sign out: " + error.message);
  }
  signInPromise = null;
}
