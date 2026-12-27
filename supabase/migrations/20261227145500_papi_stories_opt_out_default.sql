-- Align Papi Stories with the app-wide opt-out guardian control model:
-- social_enabled and profile_visible default to true for approved, non-frozen
-- students unless a guardian disables them in Veli Kontrolu or an admin suspends the account.
create or replace function dm_private.story_ok(u uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(
  select 1
  from public.students s
  where s.id = u
    and s.status = 'approved'
    and s.frozen_at is null
    and s.role = 'student'
    and public.dm_social_allowed(u, 'profile')
 )
$$;

revoke all on function dm_private.story_ok(uuid) from public, anon, authenticated;
