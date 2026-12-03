-- dm_private.teams tie-breaker düzeltmesi (t.id), ilk 15 günlük sezonda (cycleNo = 0)
-- mevcut puanların görünmesi, sonraki sezonlarda takımların 0 puanla listede kalması.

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
    and (prev_no = 0 or s.created_at >= prev_start)
    and s.created_at < prev_end
  group by t.id, t.name
  having coalesce(sum(s.points), 0) > 0
  order by sum(s.points) desc, t.id asc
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

create or replace function public.dm_team_cycle_ranking(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.students;
  info jsonb := dm_private.team_cycle_info(now());
  c_no int := (info->>'cycleNo')::int;
  c_start timestamptz := (info->>'cycleStart')::timestamptz;
  c_end timestamptz := (info->>'cycleEnd')::timestamptz;
  rows jsonb;
begin
  s := dm_private.duel_session(p_token);
  if s.id is null then
    return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.');
  end if;
  if not public.dm_social_allowed(s.id, 'social') then
    return jsonb_build_object('ok', false, 'message', 'Takım özellikleri sosyal ayarlarında kapalı.');
  end if;

  select jsonb_agg(to_jsonb(x)) into rows
  from (
    select
      t.id,
      t.name,
      t.crest,
      coalesce(sum(sc.points), 0)::int as points
    from dm_private.teams t
    left join dm_private.team_scores sc
      on sc.team_id = t.id
     and (c_no = 0 or sc.created_at >= c_start)
     and sc.created_at < c_end
    where t.deleted_at is null
      and (
        exists (select 1 from dm_private.team_members m where m.team_id = t.id)
        or exists (select 1 from dm_private.team_scores any_sc where any_sc.team_id = t.id)
      )
    group by t.id, t.name, t.crest
    order by coalesce(sum(sc.points), 0) desc, t.id asc
    limit 50
  ) x;

  return jsonb_build_object(
    'ok', true,
    'cycleNo', c_no,
    'cycleStart', c_start,
    'cycleEnd', c_end,
    'rows', coalesce(rows, '[]'::jsonb)
  );
end;
$$;

notify pgrst, 'reload schema';
