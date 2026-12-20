-- ICP engine v2: richer, scored ICP profiles.
--
-- Additive only. Existing columns keep working (edit form, approval,
-- prospect discovery). Row level security and the table-level grants on
-- public.icps already cover these new columns; no policy changes.
--
-- fit_score        0-100 weighted ICP fit, or NULL when not scored (demo)
-- confidence_level 'High' | 'Medium' | 'Low' ('' for rows created before v2)
-- details          full profile: sub-industry, use cases, structured pain
--                  points and signals, evidence sources, score breakdown...
--                  ('{}' for rows created before v2)

alter table public.icps
  add column if not exists fit_score integer
    check (fit_score is null or fit_score between 0 and 100),
  add column if not exists confidence_level text not null default '',
  add column if not exists details jsonb not null default '{}'::jsonb;
