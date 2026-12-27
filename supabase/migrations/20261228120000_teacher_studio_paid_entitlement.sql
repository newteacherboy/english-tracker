-- Unlock all Teacher Studio Premium Pro tools (Akıllı Sınav Üretici, Akıllı Otomatik Ödev,
-- Akıllı Materyal Asistanı / Yıllık Plan, Materyal Kimliğim, Öğrencime Premium Pro Hediye Et)
-- for every active teacher with a verified Google Play or App Store teacher_premium_pro subscription,
-- while preserving admin access for the teacher owner account.
create or replace function dm_private.studio_pilot_allowed(actor uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.teachers t
    where t.id = actor
      and t.active
      and t.frozen_at is null
      and (
        (t.username = 'teacher' and t.is_admin)
        or exists (
          select 1
          from public.dm_entitlements e
          where e.account_id = t.id
            and e.account_role = 'teacher'
            and e.product_key = 'teacher_premium_pro'
            and e.provider in ('google', 'apple')
            and e.state = 'active'
            and e.valid_until > now()
        )
      )
  );
$$;

revoke all on function dm_private.studio_pilot_allowed(uuid) from public, anon, authenticated;
