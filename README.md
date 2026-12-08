# GTM Engine

An AI-powered go-to-market tool: describe your business, get an AI analysis,
generate Ideal Customer Profile (ICP) hypotheses, approve the ones you want,
and discover matching prospects.

**Stack:** React 19 · TypeScript · Vite · Supabase (PostgreSQL, Auth, Edge Functions) · Zod

## User journey

1. **Business** – fill in the form; it is saved to `businesses`.
2. **Analysis** – the `analyze-business` Edge Function calls OpenAI server-side; the
   validated result is saved to `business_analyses`.
3. **ICPs** – `generate-icps` creates 3–5 hypotheses from the business + analysis;
   saved to `icps`. Users can select, edit and approve them (persisted).
4. **Prospects** – `discover-prospects` finds companies for approved ICPs and scores
   the match (0–100, with reasons); saved to `prospects`.

Everything is reloaded from Supabase, so the workflow survives a page refresh
(the open business is kept in the URL as `?business=<id>`).

## Architecture

```
Browser (React)                         Supabase
───────────────                         ────────
components/  UI only                    Auth: anonymous sign-in (one user per browser)
services/    all data access  ───────►  Postgres + Row Level Security (user_id = auth.uid())
lib/schemas  Zod validation   ───────►  Edge Functions (Deno)
                                          analyze-business   → OpenAI (key is a secret)
                                          generate-icps      → OpenAI
                                          discover-prospects → provider (demo | apollo | clay)
```

- **No secret keys in the browser.** The frontend only has the Supabase URL and
  publishable key. AI / data-provider keys are Supabase secrets read by Edge Functions.
- **Edge Functions only call external APIs.** The frontend saves results using the
  user's own session, so RLS applies to every write — no service-role key is used.
- **Every function checks the caller is signed in** (`_shared/auth.ts`).
- **All AI output is validated** with Zod on the server and again in the browser.
- **Demo fallback:** if OpenAI is unavailable or returns invalid data, functions return
  clearly labelled demo output (`isDemo: true`) instead of failing.

### Database

| Table | Belongs to | Notes |
|---|---|---|
| `businesses` | user | pre-existing table; `user_id` added |
| `business_analyses` | business | analysis JSON + `is_demo` |
| `icps` | business | selection, approval, `is_demo` |
| `prospects` | ICP + business | `source` = `demo` / `apollo` / `clay`, `is_demo` |

All child tables cascade-delete with their parent. Schema: `supabase/migrations/`.

### Adding Apollo or Clay

Implement `findCandidates()` in `supabase/functions/discover-prospects/providers/apollo.ts`
(or `clay.ts`), then:

```bash
npx supabase secrets set APOLLO_API_KEY=... PROSPECT_PROVIDER=apollo
npx supabase functions deploy discover-prospects
```

No frontend changes are needed.

## Local development

```bash
npm install
cp .env.example .env    # fill in your Supabase URL + publishable key
npm run dev
```

Checks: `npx tsc -b`, `npm run lint`, `npm run build`.

## Deploying backend changes

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --linked
npx supabase functions deploy analyze-business generate-icps discover-prospects
npx supabase secrets set OPENAI_API_KEY=...   # optional: OPENAI_MODEL (default gpt-4.1-mini)
```

Dashboard setting required: **Authentication → Sign In / Providers → Allow anonymous sign-ins**.

## Real vs demo

| Feature | Status |
|---|---|
| Save / list businesses | Real (Supabase) |
| Business analysis | Real OpenAI call; demo fallback when the API fails |
| ICP generation | Real OpenAI call; demo fallback when the API fails |
| ICP select / edit / approve | Real (persisted) |
| Prospect discovery | Demo provider (fictional `example.com` companies); Apollo/Clay stubs ready |
| Match scoring | Real rule-based scoring of each prospect against its ICP |
