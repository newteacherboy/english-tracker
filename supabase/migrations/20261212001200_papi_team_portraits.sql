CREATE OR REPLACE FUNCTION dm_private.team_snapshot(actor uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 with calendar as (select dm_private.team_today() as today),
 my_team as (select t.* from dm_private.team_members m join dm_private.teams t on t.id=m.team_id where m.student_id=actor and t.deleted_at is null),
 scores as (select s.* from dm_private.team_scores s join my_team t on t.id=s.team_id cross join calendar c where s.week=dm_private.team_week(c.today)),
 totals as (select student_id,sum(points) points from scores group by student_id)
 select jsonb_build_object(
 'ok',true,'me',actor,'capacity',(select dm_private.team_capacity(id) from my_team),'team',(select jsonb_build_object('id',id,'name',name,'crest',crest,'captain',captain) from my_team),
 'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.student_id,'name',u.username,'papi',e.value#>>'{karakter,papi}','points',coalesce(p.points,0)) order by m.joined_at)
 from dm_private.team_members m join my_team t on t.id=m.team_id join public.students u on u.id=m.student_id left join totals p on p.student_id=m.student_id left join public.extra_data e on e.student_id=m.student_id and e.key_name='yo'),'[]'),
 'points',(select coalesce(sum(points),0) from scores),
 'latest',(select jsonb_build_object('name',u.username) from scores sc join public.students u on u.id=sc.student_id
  where not public.dm_blocked(actor,sc.student_id) order by sc.created_at desc limit 1),
 'tasks',(select jsonb_build_object('premium',count(*) filter(where kind='premium'),'duel',count(*) filter(where kind='duel'),'people',count(distinct student_id)) from scores,calendar where scores.day=calendar.today),
 'requests',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'kind',q.kind,'name',t.name,'crest',t.crest,'person',u.username,'incoming',q.student_id=actor,'expiresAt',case when q.kind in ('join','invite') then q.created_at+interval '24 hours' end) order by q.created_at desc)
 from dm_private.team_requests q join dm_private.teams t on t.id=q.team_id join public.students u on u.id=q.student_id where t.deleted_at is null
 and (q.kind='transfer' or q.created_at>now()-interval '24 hours')
 and ((q.student_id=actor and q.kind in ('invite','transfer')) or (t.captain=actor and q.kind='join'))),'[]'),
 'outgoing',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'kind',q.kind,'person',u.username))
 from dm_private.team_requests q join my_team t on t.id=q.team_id join public.students u on u.id=q.student_id
 where t.captain=actor and q.kind in ('invite','transfer') and (q.kind='transfer' or q.created_at>now()-interval '24 hours')),'[]'),
 'eligible',(select team_id=(select id from my_team) from dm_private.team_week_members where student_id=actor and week=dm_private.team_week(dm_private.team_today()))
 )
$function$;

CREATE OR REPLACE FUNCTION public.dm_team_card(p_token text, p_team uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
           'papi', e.value#>>'{karakter,papi}',
           'captain', (m.student_id = t.captain)
         ) order by (m.student_id = t.captain) desc, m.joined_at asc), '[]'::jsonb)
  into m_count, members_json
  from dm_private.team_members m
  join public.students u on u.id = m.student_id
  left join public.extra_data e on e.student_id=m.student_id and e.key_name='yo'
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
$function$;
