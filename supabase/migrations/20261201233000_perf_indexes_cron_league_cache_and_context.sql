-- Zero-breaking performance & Supabase load reduction migration:
-- 1) Hot composite/expression/FK indexes
-- 2) Cron job #6 (dm-papi-progress-dispatch) 1m -> 5m
-- 3) Fast index-backed parkur_xp_seed_for + int[] set-based dm_progress_context (verified diff=0)
-- 4) 45s stampede-protected weekly_league_cache for dm_progress_league

CREATE INDEX IF NOT EXISTS idx_energy_transactions_student_reason_created
  ON public.energy_transactions (student_id, reason, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lesson_topics_active_upper_level
  ON public.lesson_topics (upper(level), category, topic_name)
  WHERE active = true;

CREATE INDEX IF NOT EXISTS idx_extra_data_key_name_student
  ON public.extra_data (key_name, student_id);

CREATE INDEX IF NOT EXISTS idx_dm_live_duels_target_id
  ON public.dm_live_duels (target_id) WHERE target_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dm_live_duels_hold_id
  ON public.dm_live_duels (hold_id) WHERE hold_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_announcement_reads_student_id
  ON public.announcement_reads (student_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_online_pings_student_id
  ON dm_private.online_pings (student_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_team_runs_team_id
  ON dm_private.team_runs (team_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_team_tickets_student_id
  ON dm_private.team_tickets (student_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_team_tickets_team_id
  ON dm_private.team_tickets (team_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_team_week_members_team_id
  ON dm_private.team_week_members (team_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_sapan_solo_runs_student_id
  ON dm_private.sapan_solo_runs (student_id);

CREATE INDEX IF NOT EXISTS idx_dm_private_team_awards_student_id
  ON dm_private.team_awards (student_id);

DO $$
DECLARE
  v_jobid bigint;
BEGIN
  SELECT jobid INTO v_jobid FROM cron.job WHERE jobname = 'dm-papi-progress-dispatch' LIMIT 1;
  IF v_jobid IS NOT NULL THEN
    PERFORM cron.alter_job(v_jobid, schedule := '*/5 * * * *');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION dm_private.parkur_xp_seed_for(actor uuid)
 RETURNS TABLE(student_id uuid, seed_xp integer, completed_stops jsonb)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 with completions as materialized (
   select distinct c.student_id, c.level_no,
     case when coalesce(e.value#>>array['baYildiz',c.level_no::text],'') ~ '^[0-9]+$'
       then least(3,greatest(1,(e.value#>>array['baYildiz',c.level_no::text])::numeric))::integer
       else 1 end stars
   from public.level_completions c
   left join public.extra_data e on e.student_id=c.student_id and e.key_name='yo'
   where c.mode='buyu' and c.student_id=actor
 ), words as (
   select w.class_no, w.unit_no,
     row_number() over(order by w.class_no,w.unit_no,w.english,w.id) rn,
     count(*) over(partition by w.class_no,w.unit_no) unit_words
   from public.word_bank w
   where w.active and w.class_no between 1 and 8 and w.unit_no>0
     and coalesce(w.english,'')<>'' and coalesce(w.turkish,'')<>''
     and exists(select 1 from completions where level_no between 1 and 999)
 ), old_units as (
   select c.student_id, 1000+w.class_no*100+w.unit_no stop_no, max(c.stars) stars
   from completions c join words w on c.level_no=(w.rn-1)/8+1
   where c.level_no between 1 and 999
   group by c.student_id, w.class_no, w.unit_no
   having count(distinct w.rn)>=max(w.unit_words)::numeric/2
 ), candidate_stops as (
   select c.student_id, c.level_no as stop_no, c.stars
   from completions c
   where c.level_no >= 1101 and c.level_no <= 1899
     and ((c.level_no - 1000) / 100) between 1 and 8
     and ((c.level_no - 1000) % 100) > 0
     and exists (
       select 1 from public.word_bank w
       where w.active
         and w.class_no = (c.level_no - 1000) / 100
         and w.unit_no = (c.level_no - 1000) % 100
         and coalesce(w.english,'')<>'' and coalesce(w.turkish,'')<>''
     )
   union all select student_id, stop_no, stars from old_units
 ), stops as (
   select student_id, stop_no, max(stars) stars from candidate_stops group by student_id, stop_no
 ), totals as (
   select student_id,
     sum(case stars when 3 then 60 when 2 then 48 else 42 end)::integer seed_xp,
     jsonb_agg(jsonb_build_object('stop',stop_no,'stars',stars,'xp',case stars when 3 then 60 when 2 then 48 else 42 end) order by stop_no) completed_stops
   from stops group by student_id
 )
 select s.id, coalesce(t.seed_xp,0), coalesce(t.completed_stops,'[]'::jsonb)
 from public.students s left join totals t on t.student_id=s.id
 where s.role='student' and s.id=actor;
$function$;

CREATE TABLE IF NOT EXISTS dm_private.weekly_league_cache (
  week date PRIMARY KEY,
  payload jsonb NOT NULL,
  computed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dm_private.weekly_league_cache ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION dm_private.compute_progress_league(week date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with bounds as (
    select
      week::timestamp at time zone 'Europe/Istanbul' as a,
      (week + 7)::timestamp at time zone 'Europe/Istanbul' as b
  ),
  eligible as materialized (
    select
      s.id,
      s.username,
      s.class_no,
      public.dm_student_level(coalesce((e.value->>'totalXp')::numeric, 0)) as level
    from public.students s
    left join public.extra_data e
      on e.student_id = s.id and e.key_name = 'yo'
    where s.status = 'approved'
      and s.role = 'student'
      and s.id <> 'dcde2026-1015-4000-8000-000000000001'::uuid
  ),
  qualified as materialized (
    select * from eligible where level >= 5
  ),
  run_ev as (
    select
      r.student_id,
      (r.created_at at time zone 'Europe/Istanbul')::date as d,
      r.xp::numeric as p
    from public.dm_game_reward_runs r
    cross join bounds
    join qualified q on q.id = r.student_id
    where week >= date '2026-11-23'
      and r.xp > 0
      and r.created_at >= bounds.a
      and r.created_at < bounds.b
  ),
  lp_ev as (
    select
      p.student_id,
      (p.first_at at time zone 'Europe/Istanbul')::date as d,
      80::numeric as p
    from (
      select
        lp.student_id,
        min(lp.completed_at) as first_at
      from public.lesson_progress lp
      join qualified q on q.id = lp.student_id
      where week >= date '2026-11-23'
        and lp.test_success
      group by lp.student_id, lp.level, lp.category, lp.topic_name
    ) p
    cross join bounds
    where p.first_at >= bounds.a
      and p.first_at < bounds.b
  ),
  daily_xp as (
    select student_id, d, sum(p) as day_points
    from (
      select * from run_ev
      union all
      select * from lp_ev
    ) u
    group by student_id, d
  ),
  weekly_xp as (
    select student_id, coalesce(sum(least(public.dm_plan_limit(student_id,'leagueDailyCap'), day_points)), 0::numeric) as xp
    from daily_xp
    group by student_id
  ),
  base as materialized (
    select
      q.id,
      q.username,
      q.class_no,
      q.level,
      case
        when week < date '2026-11-23' then public.dm_competitive_xp(q.id, week)
        else coalesce(wx.xp, 0::numeric)
      end as xp
    from qualified q
    left join weekly_xp wx on wx.student_id = q.id
  ),
  active_ent as materialized (
    select account_id, account_role, product_key
    from public.dm_entitlements
    where state = 'active'
      and (valid_until is null or valid_until > now())
  ),
  guest_info as materialized (
    select
      g.student_id,
      a.teacher_id,
      (t.is_admin and t.username = 'teacher') as is_admin_teacher
    from public.teacher_portal_guests g
    join public.teacher_portal_access a
      on a.id = g.access_id and a.state = 'approved'
    join public.teachers t
      on t.id = a.teacher_id and t.active and t.frozen_at is null
    where g.alias = 'Premium Oyun'
      and g.preview
  ),
  student_plan as (
    select
      b.id,
      case
        when gi.is_admin_teacher then 'premium_pro'
        when gi.teacher_id is not null then
          case
            when exists (
              select 1 from active_ent ae
              where ae.account_id = gi.teacher_id
                and ae.account_role = 'teacher'
                and ae.product_key = 'teacher_premium_pro'
            ) then 'premium_pro'
            when exists (
              select 1 from active_ent ae
              where ae.account_id = gi.teacher_id
                and ae.account_role = 'teacher'
                and ae.product_key = 'teacher_pro'
            ) then 'pro'
            else 'free'
          end
        when exists (
          select 1 from active_ent ae
          where ae.account_id = b.id
            and ae.account_role = 'student'
            and ae.product_key = any (array[
              'diji_premium_pro','premium','premium_plus','premium_max',
              'diji_premium','diji_premium_plus','diji_premium_max'
            ])
        ) then 'premium_pro'
        when exists (
          select 1 from active_ent ae
          where ae.account_id = b.id
            and ae.account_role = 'student'
            and ae.product_key = 'diji_pro'
        ) then 'pro'
        else 'free'
      end as membership_tier
    from base b
    left join guest_info gi on gi.student_id = b.id
  ),
  tier as (
    select
      b.*,
      case
        when b.level >= 15 and b.xp >= 1800 then 'sampiyon'
        when b.level >= 10 and b.xp >= 750 then 'super'
        else 'yerel'
      end as league,
      sp.membership_tier
    from base b
    join student_plan sp on sp.id = b.id
  ),
  ranks as (
    select
      *,
      row_number() over (partition by league order by xp desc, username, id) as rank
    from tier
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id,
    'name', username,
    'class', class_no,
    'level', level,
    'xp', xp,
    'league', league,
    'rank', rank,
    'membership_tier', membership_tier
  ) order by xp desc, username, id), '[]')
  from ranks;
$function$;

CREATE OR REPLACE FUNCTION public.dm_progress_league(week date DEFAULT (date_trunc('week'::text, (now() AT TIME ZONE 'Europe/Istanbul'::text)))::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_week date := dm_progress_league.week;
  v_cached jsonb;
  v_computed_at timestamptz;
  v_fresh jsonb;
  v_got_lock boolean;
begin
  select c.payload, c.computed_at
    into v_cached, v_computed_at
  from dm_private.weekly_league_cache c
  where c.week = v_week;

  if v_cached is not null and v_computed_at > now() - interval '45 seconds' then
    return v_cached;
  end if;

  v_got_lock := pg_try_advisory_xact_lock(hashtextextended('dm_progress_league:' || v_week::text, 91));
  if not v_got_lock and v_cached is not null then
    return v_cached;
  end if;

  v_fresh := dm_private.compute_progress_league(v_week);

  begin
    insert into dm_private.weekly_league_cache(week, payload, computed_at)
    values (v_week, v_fresh, now())
    on conflict on constraint weekly_league_cache_pkey do update
      set payload = excluded.payload,
          computed_at = excluded.computed_at;
  exception when read_only_sql_transaction then
    null;
  end;

  return v_fresh;
end;
$function$;

CREATE OR REPLACE FUNCTION public.dm_progress_context(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v jsonb;
  l int;
  preserved_arr int[];
  done_arr int[];
  done jsonb;
  units jsonb := '[]';
  comp jsonb := '[]';
  group_stops jsonb;
  group_arr int[];
  b int;
  n int;
  cnt int;
  lessons jsonb;
  ready boolean;
  ch jsonb := '{}';
  cl int;
  cid text;
  feed boolean;
  claimed_chests text[];
  u0_arr int[];
begin
  select value into v from public.extra_data where student_id = actor and key_name = 'yo';
  v := coalesce(v, '{}');
  l := public.dm_student_level(coalesce((v->>'totalXp')::numeric, 0));

  select coalesce(array_agg(distinct stop_no order by stop_no), '{}'::int[])
    into preserved_arr
  from (
    select (x->>'stop')::int as stop_no
    from dm_private.parkur_xp_seed_for(actor) p
    cross join lateral jsonb_array_elements(p.completed_stops) x
    union
    select c.level_no
    from public.level_completions c
    where c.student_id = actor
      and c.mode = 'buyu'
      and (c.level_no between 1000 and 1999 or c.level_no between 210000 and 290000)
  ) preserved;

  done_arr := preserved_arr;

  for b in 0..3 loop
    select coalesce(g.group_stops, '[]'::jsonb) into group_stops
    from dm_private.progress_wb_groups g where g.grp = b;
    group_stops := coalesce(group_stops, '[]'::jsonb);

    select coalesce(array_agg((x.value)::text::int), '{}'::int[]) into group_arr
    from jsonb_array_elements(group_stops) x;

    if b = 0 then
      u0_arr := group_arr;
    end if;

    select coalesce(array_agg(distinct s order by s), '{}'::int[]) into done_arr
    from (
      select unnest(done_arr) as s
      union
      select gs as s
      from unnest(group_arr) as gs
      where (
        ((gs/100)*100 + (((gs%100) - 51)/3) + 1) = any(preserved_arr)
        or (
          (gs % 100) between 51 and 53
          and (1000 + ((gs - 200000)/10000)*100 + ((gs - 200000)%10000)/100) = any(preserved_arr)
        )
      )
      and exists (
        select 1 from dm_private.progress_wb_units u
        where u.class_no = ((gs - 200000)/10000)
          and u.unit_no = ((gs - 200000)%10000)/100
          and ((gs % 100) - 50) <= u.parts
      )
    ) expanded;

    units := units || jsonb_build_array(group_stops);
    n := coalesce(array_length(group_arr, 1), 0);
    select count(*) into cnt from unnest(group_arr) gs where gs = any(done_arr);
    comp := comp || jsonb_build_array(n > 0 and cnt = n);
  end loop;

  done := coalesce(to_jsonb(done_arr), '[]'::jsonb);
  feed := coalesce(array_length(u0_arr, 1), 0) >= 2
          and u0_arr[1] = any(done_arr)
          and u0_arr[2] = any(done_arr);

  with successes as materialized (
    select distinct upper(p.level) as level, p.category, p.topic_name
    from public.lesson_progress p
    where p.student_id = actor and p.test_success and upper(p.level) in ('A1','A2','B1')
  ), completion as (
    select upper(t.level) as level, bool_and(p.level is not null) as done
    from public.lesson_topics t
    left join successes p
      on p.level = upper(t.level) and p.category = t.category and p.topic_name = t.topic_name
    where t.active and upper(t.level) in ('A1','A2','B1')
    group by upper(t.level)
  )
  select jsonb_build_object(
    'A1', true,
    'A2', coalesce(bool_or(completion.done) filter (where level = 'A1'), false),
    'B1', coalesce(bool_or(completion.done) filter (where level = 'A2'), false),
    'B2', coalesce(bool_or(completion.done) filter (where level = 'B1'), false)
  ) into lessons from completion;

  select coalesce(array_agg(reward_key), '{}'::text[]) into claimed_chests
  from public.dm_progress_rewards
  where student_id = actor and kind = 'chest'
    and reward_key = any(array['bronze','silver','gold','crystal','legend']);

  for b in 0..4 loop
    cid := (array['bronze','silver','gold','crystal','legend'])[b+1];
    cl := (array[5,14,24,34,40])[b+1];
    ready := l >= cl;
    if b = 0 then
      ready := ready
               and coalesce(array_length(u0_arr, 1), 0) >= 3
               and u0_arr[1] = any(done_arr)
               and u0_arr[2] = any(done_arr)
               and u0_arr[3] = any(done_arr);
    elsif b = 1 then
      select count(*) into cnt from unnest(u0_arr) gs where gs = any(done_arr);
      ready := ready and cnt >= ceil(coalesce(array_length(u0_arr, 1), 0) / 2.0) and cnt > 0;
    else
      for n in 0..b-1 loop
        ready := ready and (comp->>n)::boolean;
      end loop;
    end if;
    ch := jsonb_set(ch, array[cid], to_jsonb(
      case
        when cid = any(claimed_chests) then 'claimed'
        when ready then 'ready'
        else 'locked'
      end
    ));
  end loop;

  return jsonb_build_object(
    'levelEarlyAccess', public.dm_level_early_access(actor),
    'level', l,
    'feed', feed,
    'done', done,
    'units', units,
    'complete', comp,
    'lessons', lessons,
    'chests', ch,
    'owned', coalesce(v#>'{karakter,sahip}', '[]'),
    'yo', v
  );
end;
$function$;
