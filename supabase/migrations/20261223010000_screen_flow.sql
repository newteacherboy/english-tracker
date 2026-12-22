alter table public.dm_splash_preferences
  add column if not exists screens jsonb;
