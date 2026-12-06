create or replace function public.dm_capture_weekly_xp()
returns trigger language plpgsql set search_path = '' as $$
declare
  local_today date := (now() at time zone 'Europe/Istanbul')::date;
  week_start date := date_trunc('week',local_today::timestamp)::date;
  week_key text := to_char(local_today,'IYYY') || '-H' || extract(week from local_today)::int;
  league jsonb;
  logged_xp numeric;
  league_xp numeric;
  active_days integer;
begin
  if new.key_name<>'yo' or jsonb_typeof(new.value)<>'object' then return new; end if;

  -- A stale device save must preserve a newly issued server reward.
  if tg_op='UPDATE' and old.value ? 'dmRewardVersion'
     and coalesce((new.value->>'dmRewardVersion')::bigint,0)<coalesce((old.value->>'dmRewardVersion')::bigint,0)
  then
    new.value := old.value;
    return new;
  end if;

  -- Some rewards update the authoritative day log and profile XP without sending league fields.
  select coalesce(sum(d.value::text::numeric),0), count(*) filter (where d.value::text::numeric>0)
  into logged_xp,active_days
  from jsonb_each(case when jsonb_typeof(new.value->'log')='object' then new.value->'log' else '{}'::jsonb end) d
  where d.key>=week_start::text and d.key<=local_today::text and jsonb_typeof(d.value)='number';

  league := case when jsonb_typeof(new.value->'lig')='object' then new.value->'lig' else '{}'::jsonb end;
  league_xp := case when public.dm_week_start(league->>'hafta')=week_start then coalesce((league->>'xp')::numeric,0) else 0 end;
  league_xp := greatest(0,least(1000000,greatest(logged_xp,league_xp)));
  if league_xp=0 and active_days=0 and public.dm_week_start(league->>'hafta') is distinct from week_start then return new; end if;

  new.value := jsonb_set(new.value,'{lig}',league || jsonb_build_object('hafta',week_key,'xp',league_xp));
  insert into public.dm_weekly_xp(student_id,week_start,xp,active_days)
  values(new.student_id,week_start,league_xp,active_days)
  on conflict on constraint dm_weekly_xp_pkey do update
  set xp=greatest(dm_weekly_xp.xp,excluded.xp),
      active_days=greatest(dm_weekly_xp.active_days,excluded.active_days),
      updated_at=now()
  where dm_weekly_xp.xp<excluded.xp or dm_weekly_xp.active_days<excluded.active_days;
  return new;
end;
$$;
