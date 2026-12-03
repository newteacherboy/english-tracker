-- 1) Takımlar sıralamasından açılan Takım Kartı RPC'si (üye sayısı, kapasite, üyeler, puanlar, katılma durumu)
-- 2) Kimlik kartındaki süslü "Tebrik Et" butonu için günlük 1 seferlik tebrik kaydı + uygulama içi bildirim.

create table if not exists dm_private.congratulate_log (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.students(id) on delete cascade,
  target_id uuid not null references public.students(id) on delete cascade,
  sender_name text not null,
  target_name text not null,
  reward_day date not null,
  created_at timestamptz not null default now(),
  unique (sender_id, target_id, reward_day)
);
alter table dm_private.congratulate_log enable row level security;
grant select on dm_private.congratulate_log to service_role;

create or replace function public.dm_team_card(p_token text, p_team uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.students;
  t dm_private.teams;
  my_team_id uuid;
  cap int;
  m_count int;
  members_json jsonb;
  pts_all int;
  pts_cycle int;
  info jsonb := dm_private.team_cycle_info(now());
  c_no int := (info->>'cycleNo')::int;
  c_start timestamptz := (info->>'cycleStart')::timestamptz;
  c_end timestamptz := (info->>'cycleEnd')::timestamptz;
  req_sent boolean;
begin
  s := dm_private.duel_session(p_token);
  if s.id is null then
    return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.');
  end if;
  if not public.dm_social_allowed(s.id, 'social') then
    return jsonb_build_object('ok', false, 'message', 'Takım özellikleri sosyal ayarlarında kapalı.');
  end if;

  select * into t from dm_private.teams where id = p_team and deleted_at is null;
  if t.id is null then
    return jsonb_build_object('ok', false, 'message', 'Bu takım artık aktif değil.');
  end if;

  select m.team_id into my_team_id from dm_private.team_members m where m.student_id = s.id;
  cap := dm_private.team_capacity(t.id);

  select count(*)::int,
         coalesce(jsonb_agg(jsonb_build_object(
           'name', u.username,
           'captain', (m.student_id = t.captain)
         ) order by (m.student_id = t.captain) desc, m.joined_at asc), '[]'::jsonb)
  into m_count, members_json
  from dm_private.team_members m
  join public.students u on u.id = m.student_id
  where m.team_id = t.id;

  select coalesce(sum(sc.points), 0)::int into pts_all
  from dm_private.team_scores sc where sc.team_id = t.id;

  select coalesce(sum(sc.points), 0)::int into pts_cycle
  from dm_private.team_scores sc
  where sc.team_id = t.id
    and (c_no = 0 or sc.created_at >= c_start)
    and sc.created_at < c_end;

  select exists(
    select 1 from dm_private.team_requests r
    where r.team_id = t.id and r.student_id = s.id and r.kind = 'join'
      and r.created_at > now() - interval '24 hours'
  ) into req_sent;

  return jsonb_build_object(
    'ok', true,
    'team', jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'crest', t.crest,
      'memberCount', m_count,
      'capacity', cap,
      'members', members_json,
      'pointsAll', pts_all,
      'pointsCycle', pts_cycle,
      'isMember', (my_team_id = t.id),
      'hasOtherTeam', (my_team_id is not null and my_team_id <> t.id),
      'requested', req_sent,
      'isFull', (cap is not null and m_count >= cap),
      'canJoin', (my_team_id is null and not req_sent and (cap is null or m_count < cap))
    )
  );
end;
$$;

create or replace function public.dm_student_congratulate(p_token text, p_target text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.students;
  t public.students;
  today date := (now() at time zone 'Europe/Istanbul')::date;
  new_id uuid;
begin
  s := dm_private.duel_session(p_token);
  if s.id is null or s.username = 'dijimedu_demo' then
    return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.');
  end if;
  if not public.dm_social_allowed(s.id, 'social') then
    return jsonb_build_object('ok', false, 'message', 'Sosyal özellikler hesabında kapalı.');
  end if;

  select * into t
  from public.students x
  where lower(trim(x.username)) = lower(trim(coalesce(p_target, '')))
    and x.status = 'approved' and x.frozen_at is null
  limit 1;

  if t.id is null then
    return jsonb_build_object('ok', false, 'message', 'Bu öğrenci bulunamadı.');
  end if;
  if t.id = s.id then
    return jsonb_build_object('ok', false, 'message', 'Kendini tebrik edemezsin.');
  end if;
  if public.dm_blocked(s.id, t.id) or not public.dm_social_allowed(t.id, 'social') then
    return jsonb_build_object('ok', false, 'message', 'Bu öğrenciye şu an tebrik gönderilemiyor.');
  end if;

  insert into dm_private.congratulate_log(sender_id, target_id, sender_name, target_name, reward_day)
  values (s.id, t.id, s.username, t.username, today)
  on conflict (sender_id, target_id, reward_day) do nothing
  returning id into new_id;

  if new_id is null then
    return jsonb_build_object('ok', true, 'already', true, 'message', t.username || ' adlı öğrenciyi bugün zaten tebrik ettin! 🎉');
  end if;

  perform dm_private.center_event(
    t.id,
    'congrats:' || new_id::text,
    'odul',
    '🎉 Yeni Tebrik!',
    s.username || ' seni tebrik etti! Harika gidiyorsun! 🌟',
    jsonb_build_object('sender', s.username, 'routeTab', 'profil'),
    s.id
  );

  return jsonb_build_object(
    'ok', true,
    'id', new_id,
    'senderName', s.username,
    'targetName', t.username
  );
end;
$$;

revoke all on function public.dm_team_card(text, uuid) from public;
grant execute on function public.dm_team_card(text, uuid) to anon, authenticated;

revoke all on function public.dm_student_congratulate(text, text) from public;
grant execute on function public.dm_student_congratulate(text, text) to anon, authenticated;

create or replace function public.dm_congratulate_push_lookup(p_id uuid, p_sender uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id,
    'targetId', c.target_id,
    'senderName', c.sender_name,
    'targetName', c.target_name,
    'createdAt', c.created_at
  )
  from dm_private.congratulate_log c
  where c.id = p_id
    and c.sender_id = p_sender
    and c.created_at > now() - interval '90 seconds'
  limit 1;
$$;
revoke all on function public.dm_congratulate_push_lookup(uuid, uuid) from public, anon, authenticated;
grant execute on function public.dm_congratulate_push_lookup(uuid, uuid) to service_role;

notify pgrst, 'reload schema';
