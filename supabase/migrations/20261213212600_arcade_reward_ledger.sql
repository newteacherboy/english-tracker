create or replace function public.dm_arcade_xp_claim(p_actor uuid, p_receipts jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v jsonb;
  gained integer := 0;
  daily record;
  daily_xp integer := 0;
  weekly_xp integer := 0;
  earned_gold integer := 0;
  version bigint;
  local_now timestamp := now() at time zone 'Europe/Istanbul';
  day_key text := to_char(local_now, 'YYYY-MM-DD');
  week_key text := to_char(local_now, 'IYYY') || '-H' || extract(week from local_now)::int;
  week_xp numeric;
begin
  if not exists (
    select 1 from public.students where id=p_actor and role='student'
      and status='approved' and frozen_at is null and username<>'dijimedu_demo'
  ) then return jsonb_build_object('xp',0,'eligible',false); end if;

  select value into v from public.extra_data
  where student_id=p_actor and key_name='yo' for update;
  if not found then raise exception 'Student progress is required'; end if;

  for daily in
    with inserted as (
      insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold,created_at)
      select p_actor, receipt.key, receipt.game, 0, '{}'::integer[], receipt.xp,
        case when receipt.game='dortnala' then 50 else 0 end,
        coalesce(r.started_at+make_interval(secs=>r.pause_seconds+coalesce(r.elapsed_at_finish,0)),now())
      from jsonb_to_recordset(p_receipts) as receipt(key text, game text, xp integer)
      left join public.dm_dortnala_runs r on receipt.game='dortnala' and r.student_id=p_actor
        and receipt.key='arcade:dortnala:'||r.run_id::text and r.result='win'
      where (receipt.game in ('vinc','balikci') and receipt.xp between 5 and 49)
         or (receipt.game='kafa' and receipt.xp=150 and receipt.key like 'arcade:kafa:%')
         or (receipt.game='dortnala' and receipt.xp=300 and receipt.key like 'arcade:dortnala:%')
      on conflict (student_id,run_id) do nothing
      returning xp,gold,(created_at at time zone 'Europe/Istanbul')::date as earned_day
    )
    select earned_day,sum(xp)::int as xp,sum(gold)::int as gold from inserted group by earned_day
  loop
    gained := gained+daily.xp;
    earned_gold := earned_gold+daily.gold;
    v := jsonb_set(v,'{log}',coalesce(v->'log','{}'));
    v := jsonb_set(v,array['log',to_char(daily.earned_day,'YYYY-MM-DD')],
      to_jsonb(coalesce((v#>>array['log',to_char(daily.earned_day,'YYYY-MM-DD')])::numeric,0)+daily.xp));
    if daily.earned_day=local_now::date then daily_xp := daily_xp+daily.xp; end if;
    if date_trunc('week',daily.earned_day::timestamp)=date_trunc('week',local_now)
      then weekly_xp := weekly_xp+daily.xp; end if;
  end loop;
  if gained=0 then return jsonb_build_object('xp',0,'yo',v); end if;

  version := greatest(
    floor(extract(epoch from clock_timestamp())*1000)::bigint,
    coalesce((v->>'guncelleme')::bigint,0)+1,
    coalesce((v->>'dmRewardVersion')::bigint,0)+1
  );
  v := v || jsonb_build_object(
    'totalXp', coalesce((v->>'totalXp')::numeric,0)+gained,
    'guncelleme',version,'dmRewardVersion',version,'dmProgressProtocol',1
  );
  if earned_gold>0 then v := jsonb_set(v,'{altin}',to_jsonb(coalesce((v->>'altin')::numeric,0)+earned_gold)); end if;
  if daily_xp>0 then
    v := jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day_key then v->'xpGun' else jsonb_build_object('tarih',day_key,'xp',0) end);
    v := jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+daily_xp));
  end if;
  if weekly_xp>0 then
    week_xp := case when v#>>'{lig,hafta}'=week_key then coalesce((v#>>'{lig,xp}')::numeric,0) else 0 end;
    v := jsonb_set(v,'{lig}',coalesce(v->'lig','{}') || jsonb_build_object('hafta',week_key,'xp',week_xp+weekly_xp));
  end if;
  update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
  if earned_gold>0 then
    update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric),gold=(v->>'altin')::numeric where id=p_actor;
    return jsonb_build_object('xp',gained,'gold',earned_gold,'yo',v);
  end if;
  update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric) where id=p_actor;
  return jsonb_build_object('xp',gained,'yo',v);
end;
$$;
revoke all on function public.dm_arcade_xp_claim(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.dm_arcade_xp_claim(uuid,jsonb) to service_role;
