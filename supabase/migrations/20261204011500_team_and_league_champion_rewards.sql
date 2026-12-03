-- 15 günlük Takım Şampiyonu & Haftalık Şampiyonlar Ligi (Pazartesi 00:01) 24 saatlik Premium Pro hediyesi
-- ve ilk girişte 1 seferlik canlı geri sayaçlı tebrik duyurusu.

create table if not exists dm_private.team_champion_cycles (
  cycle_no integer primary key,
  cycle_start timestamptz not null,
  cycle_end timestamptz not null,
  reward_ends_at timestamptz not null,
  team_id uuid references dm_private.teams(id) on delete set null,
  team_name text not null,
  team_points integer not null default 0,
  member_ids uuid[] not null default '{}',
  settled_at timestamptz not null default now()
);
alter table dm_private.team_champion_cycles enable row level security;

create table if not exists dm_private.champion_reward_receipts (
  student_id uuid not null references public.students(id) on delete cascade,
  notice_key text not null,
  claimed_at timestamptz not null default now(),
  primary key (student_id, notice_key)
);
alter table dm_private.champion_reward_receipts enable row level security;

-- 15 günlük sezon başlangıç noktası (Europe/Istanbul: 2026-12-04 00:00:00)
create or replace function dm_private.team_cycle_info(at_ts timestamptz default now())
returns jsonb language sql immutable set search_path = '' as $$
  with params as (
    select
      (timestamp '2026-12-04 00:00:00' at time zone 'Europe/Istanbul') as anchor,
      interval '15 days' as span
  ),
  calc as (
    select
      anchor,
      span,
      greatest(0, floor(extract(epoch from (at_ts - anchor)) / extract(epoch from span))::int) as cycle_no
    from params
  )
  select jsonb_build_object(
    'cycleNo', cycle_no,
    'cycleStart', anchor + (cycle_no * span),
    'cycleEnd', anchor + ((cycle_no + 1) * span)
  ) from calc;
$$;

-- Biten son 15 günlük dönemin 1. takımını kesinleştirir ve üyelerini kaydeder.
create or replace function dm_private.settle_team_champion_cycle()
returns void language plpgsql security definer set search_path = '' as $$
declare
  info jsonb := dm_private.team_cycle_info(now());
  curr_no int := (info->>'cycleNo')::int;
  prev_no int := curr_no - 1;
  prev_start timestamptz;
  prev_end timestamptz;
  winner_id uuid;
  winner_name text;
  winner_pts int;
  members uuid[];
begin
  if prev_no < 0 then return; end if;
  if exists(select 1 from dm_private.team_champion_cycles where cycle_no = prev_no) then return; end if;

  prev_start := (timestamp '2026-12-04 00:00:00' at time zone 'Europe/Istanbul') + (prev_no * interval '15 days');
  prev_end := prev_start + interval '15 days';

  select t.id, t.name, coalesce(sum(s.points), 0)::int
  into winner_id, winner_name, winner_pts
  from dm_private.team_scores s
  join dm_private.teams t on t.id = s.team_id
  where t.deleted_at is null
    and s.created_at >= prev_start
    and s.created_at < prev_end
  group by t.id, t.name, t.created_at
  having coalesce(sum(s.points), 0) > 0
  order by sum(s.points) desc, t.created_at asc
  limit 1;

  if winner_id is null then
    insert into dm_private.team_champion_cycles(cycle_no, cycle_start, cycle_end, reward_ends_at, team_id, team_name, team_points, member_ids)
    values (prev_no, prev_start, prev_end, prev_end + interval '24 hours', null, '', 0, '{}')
    on conflict (cycle_no) do nothing;
    return;
  end if;

  select coalesce(array_agg(m.student_id), '{}')
  into members
  from dm_private.team_members m
  where m.team_id = winner_id;

  insert into dm_private.team_champion_cycles(cycle_no, cycle_start, cycle_end, reward_ends_at, team_id, team_name, team_points, member_ids)
  values (prev_no, prev_start, prev_end, prev_end + interval '24 hours', winner_id, winner_name, winner_pts, members)
  on conflict (cycle_no) do nothing;
end;
$$;

-- Aktif 24 saatlik Takım Şampiyonu Premium Pro erişimi
create or replace function dm_private.team_champion_access(p_student uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1
    from dm_private.team_champion_cycles c
    where c.team_id is not null
      and now() >= c.cycle_end
      and now() < c.reward_ends_at
      and p_student = any(c.member_ids)
  );
$$;

-- Şampiyonlar Ligi birincisi: Pazartesi 00:01 -> Salı 00:01 (24 saat) Premium Pro erişimi
create or replace function dm_private.league_champion_access(p_student uuid)
returns boolean language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Istanbul') >=
      greatest(timestamp '2026-11-30 00:01',
        date_trunc('week', now() at time zone 'Europe/Istanbul') + interval '1 minute')
    and (now() at time zone 'Europe/Istanbul') <
      date_trunc('week', now() at time zone 'Europe/Istanbul') + interval '24 hours 1 minute'
    and exists (
      select 1 from public.dm_weekly_results r
      where r.student_id = p_student
        and r.week_start = date_trunc('week', now() at time zone 'Europe/Istanbul')::date - 7
        and r.league = 'sampiyon' and r.rank_no = 1 and r.gold = 500 and r.xp > 0
    );
$$;

-- dm_plan artık hem Şampiyonlar Ligi hem 15 günlük Takım Şampiyonu 24 saatlik Premium Pro ödülünü tanır.
create or replace function public.dm_plan(actor uuid, account_role text default 'student'::text)
 returns text
 language sql
 stable
 set search_path to ''
as $function$
  select case
    when account_role='student' and (dm_private.league_champion_access(actor) or dm_private.team_champion_access(actor)) then 'premium_pro'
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

-- 1 seferlik Şampiyon Tebrik Duyurusu (Takım Şampiyonu + Şampiyonlar Ligi Şampiyonu)
create or replace function public.dm_champion_reward_notice(p_t text, p_claim_key text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  viewer public.students;
  tc dm_private.team_champion_cycles;
  local_now timestamp := now() at time zone 'Europe/Istanbul';
  monday date := date_trunc('week', local_now)::date;
  league_ends timestamptz := ((monday::timestamp + interval '24 hours 1 minute') at time zone 'Europe/Istanbul');
  selected_key text;
  inserted int;
begin
  select * into viewer from dm_private.rpc_ogrenci(p_t, '');
  if viewer.id is null or viewer.username = 'dijimedu_demo' then return null; end if;

  -- 15 günlük dönem bittiyse ilk çağrıda kesinleştir.
  perform dm_private.settle_team_champion_cycle();

  -- 1) Takım Şampiyonu kontrolü (aktif 24 saat içinde)
  select c.* into tc
  from dm_private.team_champion_cycles c
  where c.team_id is not null
    and now() >= c.cycle_end
    and now() < c.reward_ends_at
    and viewer.id = any(c.member_ids)
  order by c.cycle_no desc
  limit 1;

  if tc.cycle_no is not null then
    selected_key := 'team-cycle:' || tc.cycle_no::text;
    if p_claim_key is null or p_claim_key = selected_key then
      if not exists(select 1 from dm_private.champion_reward_receipts r where r.student_id = viewer.id and r.notice_key = selected_key) then
        if p_claim_key is not null then
          insert into dm_private.champion_reward_receipts(student_id, notice_key)
          values (viewer.id, selected_key) on conflict do nothing;
          get diagnostics inserted = row_count;
          if inserted = 0 then return null; end if;
        end if;
        return jsonb_build_object(
          'kind', 'team',
          'key', selected_key,
          'teamName', tc.team_name,
          'endsAt', tc.reward_ends_at,
          'serverNow', now(),
          'remainingMs', greatest(0, floor(extract(epoch from (tc.reward_ends_at - now())) * 1000))::bigint
        );
      end if;
    end if;
  end if;

  -- 2) Şampiyonlar Ligi 1.'si kontrolü (Pazartesi 00:01 -> Salı 00:01)
  if dm_private.league_champion_access(viewer.id) then
    selected_key := 'league-week:' || monday::text;
    if p_claim_key is null or p_claim_key = selected_key then
      if not exists(select 1 from dm_private.champion_reward_receipts r where r.student_id = viewer.id and r.notice_key = selected_key) then
        if p_claim_key is not null then
          insert into dm_private.champion_reward_receipts(student_id, notice_key)
          values (viewer.id, selected_key) on conflict do nothing;
          get diagnostics inserted = row_count;
          if inserted = 0 then return null; end if;
        end if;
        return jsonb_build_object(
          'kind', 'league',
          'key', selected_key,
          'name', viewer.username,
          'endsAt', league_ends,
          'serverNow', now(),
          'remainingMs', greatest(0, floor(extract(epoch from (league_ends - now())) * 1000))::bigint
        );
      end if;
    end if;
  end if;

  return null;
end;
$$;

-- Mevcut dm_league_champion_notice de Pazartesi 00:01 penceresine hizalansın
create or replace function public.dm_league_champion_notice(p_t text, p_claim_key text default null)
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
  elsif local_now >= greatest(timestamp '2026-11-30 00:01', monday + interval '1 minute')
    and local_now < monday + interval '24 hours 1 minute' then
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

revoke all on function dm_private.team_cycle_info(timestamptz) from public, anon, authenticated;
revoke all on function dm_private.settle_team_champion_cycle() from public, anon, authenticated;
revoke all on function dm_private.team_champion_access(uuid) from public, anon, authenticated;
grant execute on function dm_private.team_champion_access(uuid) to service_role;
revoke all on function dm_private.league_champion_access(uuid) from public, anon, authenticated;
grant execute on function dm_private.league_champion_access(uuid) to service_role;

revoke all on function public.dm_champion_reward_notice(text, text) from public;
grant execute on function public.dm_champion_reward_notice(text, text) to anon, authenticated;

-- pg_cron ile her gece 00:02 (Europe/Istanbul = 21:02 UTC) 15 günlük dönem kapanışını otomatik kontrol et
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('dm_team_champion_cycle_settle')
    where exists (select 1 from cron.job where jobname = 'dm_team_champion_cycle_settle');
    perform cron.schedule(
      'dm_team_champion_cycle_settle',
      '2 21 * * *',
      'select dm_private.settle_team_champion_cycle();'
    );
  end if;
exception when others then
  raise warning 'pg_cron schedule skipped: %', sqlerrm;
end $$;

notify pgrst, 'reload schema';
