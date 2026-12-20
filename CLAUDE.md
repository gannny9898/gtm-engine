# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server (needs .env with VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY)
npx tsc -b           # type-check the frontend (src/ only)
npm run lint         # oxlint
npm run build        # tsc -b && vite build
npm run test:icp     # offline ICP engine tests (Node test runner, no network)
OPENAI_API_KEY=... npm run eval:icp   # live ICP eval on 3 test businesses; output in tests/icp/output/ (git-ignored)
```

Run a single test: `node --import ./tests/icp/register.mjs --test --test-name-pattern="similarity" tests/icp/engine.test.ts`

Deno and the Supabase CLI are not installed globally; use `npx supabase ...` (needs `npx supabase login`). `tsc -b` does **not** check `supabase/functions/` (tsconfig.app includes only `src`), so Edge Function code is only type-checked by Deno at deploy time, or with a throwaway tsconfig that maps `npm:zod@4.6.7` to `node_modules/zod/index.d.ts` and declares `Deno`.

Deploy backend (order matters: the frontend writes the new columns, so migrate first):
```bash
npx supabase db push --linked
npx supabase functions deploy analyze-business generate-icps discover-prospects
npx supabase secrets set OPENAI_API_KEY=...   # optional: OPENAI_MODEL (default gpt-4.1-mini), ICP_SCORING_WEIGHTS (JSON)
```
Anonymous sign-ins must be enabled in the Supabase dashboard (Authentication → Sign In / Providers).

## Architecture

React 19 + Vite SPA, with Supabase (Postgres + RLS, anonymous Auth, Deno Edge Functions). Workflow: business → AI analysis → ICP hypotheses → approve → prospects.

**Data flow rule:** Edge Functions only call external APIs (OpenAI, prospect providers) and return validated JSON. They do **not** write to the database. The browser saves results with the user's own session, so RLS (`user_id = auth.uid()`) covers every write; no service-role key is used anywhere. Every function verifies the caller with `_shared/auth.ts` (`verify_jwt = false` in `supabase/config.toml` because of this).

**Frontend layers:**
- `services/`: all Supabase access (table rows ↔ camelCase types) and `functionsClient.callFunction`, which validates every function response with Zod.
- `hooks/useGtmWorkspace.ts`: the single state and actions hub for the whole workflow. Pages receive it as the `workspace` prop.
- `hooks/useHashRoute.ts`: hash routing with no library (`#/icps`); the open business is kept in `?business=<id>`.
- Components are UI only.

**Schemas exist twice:** `supabase/functions/_shared/schemas.ts` + `_shared/icpTypes.ts` (server) and `src/lib/schemas.ts` + `src/types/` (browser). Change both together. The browser re-validates everything from functions and from the DB.

**Demo fallback:** if OpenAI fails or returns invalid data, every function returns labelled demo output (`isDemo: true`, stored as `is_demo`) instead of an error. Demo output must stay clearly labelled and must never be presented as research. If the app is "all demo", the OpenAI secret or credit is missing on Supabase; this is not a code bug.

**ICP engine (`supabase/functions/generate-icps/`):**
- `pipeline.ts`: two model calls. Discovery (6–8 candidate segments, adjacent industries need a stated `fitMechanism`), then code de-duplication, then profiling with 1–5 ratings per criterion, then code rules and scoring, then a final de-duplication. The model caller is injected, so the pipeline runs offline in tests.
- `similarity.ts`: near-duplicate check on industry, use case, buyer, pain, purchasing and business model. Company size, revenue and geography are intentionally excluded.
- `evidence.ts`: evidence must cite a filled-in form field (otherwise it becomes an assumption), "verified" signals need a real input source, and segment origin (`stated` / `existing_customer` / `adjacent`) is decided from user inputs.
- `scoring.ts`: fit score = weighted ratings (`DEFAULT_WEIGHTS`, overridable via `ICP_SCORING_WEIGHTS`). Confidence is computed in code, never taken from the model.
- `prompts.ts` must not name example industries or segments; a test enforces this.
- `demo.ts` builds one segment per user input. It is never split by size and never scored.
- The flat `icps` columns (industries, company_size, personas…) are still used by the edit form and `discover-prospects`. The full profile lives in `icps.details` (jsonb, `{}` for pre-v2 rows, so the UI falls back to the flat fields).

**Tests in Node:** `tests/icp/register.mjs` maps `npm:` specifiers to `node_modules` and shims `Deno.env`. Modules under test must avoid non-erasable TS syntax (`_shared/http.ts` uses a parameter property, so don't import it from tested code).

**Migrations** (`supabase/migrations/`) are additive only: the pre-existing `businesses` table, its policy and its data must be preserved. Child tables cascade-delete from `businesses`. Regenerating ICPs deletes the old ICPs and their prospects.

`backup/` holds the originally deployed `analyze-business` for reference; it is not deployed. Prospect discovery uses a demo provider (fictional `example.com` companies); the Apollo/Clay providers are stubs selected by the `PROSPECT_PROVIDER` secret.
