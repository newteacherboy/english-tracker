-- Weekly champion reward uses settled results and Istanbul civil time.
create function dm_private.league_champion_access(p_student uuid)
returns boolean language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Istanbul') >=
      greatest(timestamp '2026-11-30 08:00',
        date_trunc('week', now() at time zone 'Europe/Istanbul') + interval '8 hours')
    and (now() at time zone 'Europe/Istanbul') <
      date_trunc('week', now() at time zone 'Europe/Istanbul') + interval '32 hours'
    and exists (
      select 1 from public.dm_weekly_results r
      where r.student_id = p_student
        and r.week_start = date_trunc('week', now() at time zone 'Europe/Istanbul')::date - 7
        and r.league = 'sampiyon' and r.rank_no = 1 and r.gold = 500 and r.xp > 0
    );
$$;
revoke all on function dm_private.league_champion_access(uuid) from public;
grant execute on function dm_private.league_champion_access(uuid) to service_role;

CREATE OR REPLACE FUNCTION public.dm_plan(actor uuid, account_role text DEFAULT 'student'::text)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case
    when account_role='student' and dm_private.league_champion_access(actor) then 'premium_pro'
    when account_role='student' and exists(
      select 1 from public.teacher_portal_guests g
      join public.teacher_portal_access a on a.id=g.access_id and a.state='approved'
      join public.teachers t on t.id=a.teacher_id and t.active and t.frozen_at is null
      where g.student_id=actor and g.alias='Premium Oyun' and g.preview
        and t.is_admin and t.username='teacher'
    ) then 'premium_pro'
    when account_role='student' and exists(
      select 1 from public.teacher_portal_guests g
      join public.teacher_portal_access a on a.id=g.access_id and a.state='approved'
      join public.teachers t on t.id=a.teacher_id and t.active and t.frozen_at is null
      where g.student_id=actor and g.alias='Premium Oyun' and g.preview
    ) then (
      select public.dm_plan(a.teacher_id,'teacher')
      from public.teacher_portal_guests g
      join public.teacher_portal_access a on a.id=g.access_id
      where g.student_id=actor and g.alias='Premium Oyun' and g.preview
      limit 1
    )
    when exists(select 1 from public.dm_entitlements e
      where e.account_id=actor and e.account_role=dm_plan.account_role and e.state='active'
        and (e.valid_until is null or e.valid_until>now())
        and e.product_key = any(case when dm_plan.account_role='teacher'
          then array['teacher_premium_pro']
          else array['diji_premium_pro','premium','premium_plus','premium_max',
            'diji_premium','diji_premium_plus','diji_premium_max'] end))
      then 'premium_pro'
    when exists(select 1 from public.dm_entitlements e
      where e.account_id=actor and e.account_role=dm_plan.account_role and e.state='active'
        and (e.valid_until is null or e.valid_until>now())
        and e.product_key=case when dm_plan.account_role='teacher' then 'teacher_pro' else 'diji_pro' end)
      then 'pro'
    else 'free'
  end
$function$;
create table dm_private.league_champion_notice_receipts (
  student_id uuid not null references public.students(id) on delete cascade,
  notice_key text not null,
  primary key (student_id, notice_key)
);
alter table dm_private.league_champion_notice_receipts enable row level security;

create table dm_private.league_champion_preview (
  student_id uuid primary key references public.students(id) on delete cascade
);
alter table dm_private.league_champion_preview enable row level security;
insert into dm_private.league_champion_preview(student_id)
select id from public.students
where lower(username) = 'ölümsüz' and role = 'student' and status = 'approved';

create function public.dm_league_champion_notice(p_t text, p_claim_key text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  viewer public.students;
  champion public.students;
  selected_key text;
  local_now timestamp := now() at time zone 'Europe/Istanbul';
  monday date := date_trunc('week', local_now)::date;
  avatar jsonb;
  inserted int;
begin
  select * into viewer from dm_private.rpc_ogrenci(p_t, '');
  if viewer.id is null then return null; end if;
  if exists(select 1 from dm_private.league_champion_preview p where p.student_id = viewer.id)
    and not exists(select 1 from dm_private.league_champion_notice_receipts r
      where r.student_id = viewer.id and r.notice_key = 'preview-v1')
    and (p_claim_key is null or p_claim_key = 'preview-v1') then
    selected_key := 'preview-v1';
    champion := viewer;
  elsif local_now >= greatest(timestamp '2026-11-30 08:00', monday + interval '8 hours')
    and local_now < monday + interval '32 hours' then
    selected_key := 'week:' || monday::text;
    if p_claim_key is not null and p_claim_key <> selected_key then return null; end if;
    if exists(select 1 from dm_private.league_champion_notice_receipts r
      where r.student_id = viewer.id and r.notice_key = selected_key) then
      if p_claim_key is not null then return null; end if;
      return jsonb_build_object('seen', true, 'winner', dm_private.league_champion_access(viewer.id));
    end if;
    select s.* into champion
    from public.dm_weekly_results r join public.students s on s.id = r.student_id
    where r.week_start = monday - 7 and r.league = 'sampiyon' and r.rank_no = 1
      and r.gold = 500 and r.xp > 0 and s.status = 'approved' and s.frozen_at is null
    order by r.student_id limit 1;
  else
    return null;
  end if;
  if champion.id is null then return null; end if;
  if p_claim_key is not null then
    insert into dm_private.league_champion_notice_receipts(student_id, notice_key)
    values (viewer.id, selected_key) on conflict do nothing;
    get diagnostics inserted = row_count;
    if inserted = 0 then return null; end if;
  end if;
  select jsonb_build_object(
      'profilKrk', value->'profilKrk',
      'karakter', jsonb_build_object('cins', value#>'{karakter,cins}', 's', value#>'{karakter,s}'))
    into avatar from public.extra_data where student_id = champion.id and key_name = 'yo';
  return jsonb_build_object('key', selected_key, 'name', champion.username,
    'winner', viewer.id = champion.id, 'preview', selected_key = 'preview-v1', 'avatar', avatar);
end;
$$;
revoke all on function public.dm_league_champion_notice(text,text) from public;
grant execute on function public.dm_league_champion_notice(text,text) to anon, authenticated;
