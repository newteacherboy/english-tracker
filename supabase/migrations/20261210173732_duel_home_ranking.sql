-- Keep one ranking for the legacy list and the authenticated student's summary.
create or replace function dm_private.duel_champion_ranks()
returns table(player_id uuid, player_name text, wins bigint, losses bigint, duel_xp bigint, place bigint)
language sql stable set search_path to ''
as $$
with sides as (
  select host_id as player_id, nullif(trim(host_name),'') as player_name,
    (outcome='host')::int as win, (outcome='guest')::int as loss,
    case when (host_reward->>'xp') ~ '^[0-9]+$' then least((host_reward->>'xp')::bigint,10000) else 0 end as earned
  from public.dm_live_duels
  where status='finished' and host_id is not null and outcome in ('host','guest','draw')
  union all
  select guest_id, nullif(trim(guest_name),''),
    (outcome='guest')::int, (outcome='host')::int,
    case when (guest_reward->>'xp') ~ '^[0-9]+$' then least((guest_reward->>'xp')::bigint,10000) else 0 end
  from public.dm_live_duels
  where status='finished' and guest_id is not null and outcome in ('host','guest','draw')
  union all
  select m.host_id, nullif(trim(sh.username),''),
    (m.host_score > m.guest_score)::int, (m.host_score < m.guest_score)::int,
    coalesce(r.xp, 0)::bigint
  from dm_private.sapan_matches m
  join public.students sh on sh.id = m.host_id
  left join public.dm_game_reward_runs r
    on r.student_id = m.host_id and r.run_id = 'duel:' || m.id || ':sapan'
  where m.state = 'finished' and m.host_id is not null and m.guest_id is not null
  union all
  select m.guest_id, nullif(trim(sg.username),''),
    (m.guest_score > m.host_score)::int, (m.guest_score < m.host_score)::int,
    coalesce(r.xp, 0)::bigint
  from dm_private.sapan_matches m
  join public.students sg on sg.id = m.guest_id
  left join public.dm_game_reward_runs r
    on r.student_id = m.guest_id and r.run_id = 'duel:' || m.id || ':sapan'
  where m.state = 'finished' and m.host_id is not null and m.guest_id is not null
)
  select player_id, max(player_name), sum(win)::bigint, sum(loss)::bigint, sum(earned)::bigint,
    row_number() over (order by sum(earned) desc, sum(win) desc, sum(loss) asc, player_id)
  from sides
  where player_name is not null
  group by player_id;
$$;

revoke all on function dm_private.duel_champion_ranks() from public, anon, authenticated;

create or replace function public.dm_duel_champions_v1(p_limit integer default 10)
returns table(player_name text, wins bigint, losses bigint, duel_xp bigint)
language sql stable security definer set search_path to ''
as $$
  select player_name, wins, losses, duel_xp
  from dm_private.duel_champion_ranks()
  order by place
  limit least(greatest(coalesce(p_limit,10),1),50);
$$;

create or replace function public.dm_duel_champions_home(p_token text)
returns jsonb
language sql stable security definer set search_path to ''
as $$
  with viewer as (select (dm_private.duel_session(p_token)).id as id),
  ranking as materialized (
    select *
    from dm_private.duel_champion_ranks()
    where place <= 30 or player_id = (select id from viewer)
  )
  select jsonb_build_object(
    'leaders', coalesce(
      (select jsonb_agg(to_jsonb(r) - 'player_id' order by place) from ranking r where place <= 30),
      '[]'::jsonb
    ),
    'me', (select to_jsonb(r) - 'player_id' from ranking r where player_id = (select id from viewer))
  );
$$;

revoke all on function public.dm_duel_champions_home(text) from public, anon, authenticated;
grant execute on function public.dm_duel_champions_home(text) to anon, authenticated;
