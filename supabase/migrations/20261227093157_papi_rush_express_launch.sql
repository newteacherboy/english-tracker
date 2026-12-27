-- Papi Rush Express. Only the server-side session and replay verifier can call this RPC.
create table dm_private.rush_launch (
  singleton boolean primary key default true check(singleton),
  starts_at timestamptz not null default clock_timestamp()
);
create table dm_private.rush_profiles (
  student_id uuid primary key references public.students(id) on delete cascade,
  today date not null, plays integer not null default 0 check(plays>=0),
  selected integer not null default 1 check(selected between 1 and 20),
  bests jsonb not null default '{}',
  xp bigint not null default 0, gold bigint not null default 0,
  wallet bigint not null default 0 check(wallet>=0),
  owned integer[] not null default array[0],
  skin integer not null default 0,
  records jsonb not null default '{}',
  active_run uuid
);
create table dm_private.rush_runs (
  student_id uuid references dm_private.rush_profiles(student_id) on delete cascade,
  run_id uuid not null, stage integer not null check(stage between 1 and 20),
  seed integer not null, started_at timestamptz not null default clock_timestamp(),
  receipt jsonb,
  primary key(student_id,run_id)
);
alter table dm_private.rush_launch enable row level security;
alter table dm_private.rush_profiles enable row level security;
alter table dm_private.rush_runs enable row level security;
revoke all on dm_private.rush_launch,dm_private.rush_profiles,dm_private.rush_runs from public,anon,authenticated;
grant select on dm_private.rush_launch to service_role;
grant select,insert,update on dm_private.rush_profiles,dm_private.rush_runs to service_role;

insert into dm_private.rush_launch(starts_at) values ('2027-01-11 12:30+03');
CREATE OR REPLACE FUNCTION public.dm_rush_play(p_actor uuid, p_op text, p_run uuid, p_stage integer, p_proof jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  ts timestamptz:=clock_timestamp();
  local_day date:=(ts at time zone 'Europe/Istanbul')::date;
  dk text:=to_char(local_day,'YYYY-MM-DD');
  wk text:=to_char(local_day,'IYYY')||'-H'||extract(week from local_day)::int;
  opens timestamptz;
  plan text; cap int; used int;
  player dm_private.rush_profiles%rowtype;
  attempt dm_private.rush_runs%rowtype;
  response jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
  score int; price int; collected int; meters int; duration numeric; won boolean;
  bonus_xp int; bonus_gold int; ver bigint; weekxp numeric;
begin
  select starts_at into opens from dm_private.rush_launch where singleton;
  if opens is null then return jsonb_build_object('ok',false,'code','offline'); end if;
  if p_op='clock' then return jsonb_build_object('ok',true,'launchAt',opens,'serverNow',ts);end if;
  if p_actor is null or p_op not in ('status','start','finish','buy') or p_op is null or
     (p_op<>'status' and (p_run is null or p_stage is null or p_stage not between 1 and 20)) then
    return jsonb_build_object('ok',false,'code','bad_request');
  end if;
  if not exists(select 1 from public.students where id=p_actor and status='approved' and role='student'
     and frozen_at is null and username<>'dijimedu_demo')
     or exists(select 1 from public.teacher_portal_guests where student_id=p_actor) then
    return jsonb_build_object('ok',false,'code','account');
  end if;
  plan:=public.dm_plan(p_actor,'student');
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'rush',local_day); end if; 
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk);
  if ts<opens and plan is distinct from 'premium_pro' and p_op<>'finish' then
    return response||jsonb_build_object('ok',false,'code','early');
  end if;
  if p_op in ('start','buy') then
    insert into dm_private.rush_profiles(student_id,today) values(p_actor,local_day)
      on conflict(student_id) do nothing;
  end if;
  if p_op='status' then
    select * into player from dm_private.rush_profiles where student_id=p_actor;
  else
    select * into player from dm_private.rush_profiles where student_id=p_actor for update;
    if not found then return response||jsonb_build_object('ok',false,'code','no_run'); end if;
  end if;
  used:=case when player.today=local_day then player.plays else 0 end;
  if p_op<>'status' then
    select * into attempt from dm_private.rush_runs where student_id=p_actor and run_id=p_run;
    if found and attempt.stage<>p_stage then return response||jsonb_build_object('ok',false,'code','wrong_run'); end if;
  end if;
  if p_op='buy' then
    if p_stage>7 then return response||jsonb_build_object('ok',false,'code','bad_request'); end if;
    if not (p_stage-1=any(player.owned)) then
      price:=(array[0,1500,2800,4500,6800,9500,13500])[p_stage];
      if player.wallet<price then return response||jsonb_build_object('ok',false,'code','funds'); end if;
      player.wallet:=player.wallet-price;
      player.owned:=array_append(player.owned,p_stage-1);
    end if;
    update dm_private.rush_profiles set wallet=player.wallet,owned=player.owned,skin=p_stage-1
      where student_id=p_actor returning * into player;
  elsif p_op='start' then
    if attempt.run_id is not null then
      if player.active_run is distinct from p_run or attempt.receipt is not null or ts-attempt.started_at>interval '3 hours' then
        return response||jsonb_build_object('ok',false,'code','closed');
      end if;
    else
      if p_stage>1 and not (player.bests ? (p_stage-1)::text) then return response||jsonb_build_object('ok',false,'code','locked'); end if;
      if cap is not null and used>=cap then
        return response||jsonb_build_object('ok',false,'code','limit','remaining',0);
      end if;
      if cap is not null then used:=used+1; end if;
      insert into dm_private.rush_runs(student_id,run_id,stage,seed)
      values(p_actor,p_run,p_stage,floor(random()*2147483646)::integer+1) returning * into attempt;
      update dm_private.rush_profiles set today=local_day,plays=used,selected=p_stage,active_run=p_run
        where student_id=p_actor returning * into player;
    end if;
    response:=response||jsonb_build_object('seed',attempt.seed,'run',p_run);
  elsif p_op='finish' then
    if attempt.run_id is null then return response||jsonb_build_object('ok',false,'code','no_run'); end if;
    if attempt.receipt is not null then
      paid:=attempt.receipt;
      select value into v from public.extra_data where student_id=p_actor and key_name='yo';
    else
      if player.active_run is distinct from p_run or ts-attempt.started_at>interval '3 hours' then
        return response||jsonb_build_object('ok',false,'code','closed');
      end if;
      collected:=(p_proof->>'coins')::int;
      meters:=(p_proof->>'meters')::int;
      duration:=(p_proof->>'ticks')::numeric/90;
      won:=(p_proof->>'won')::boolean;
      score:=(p_proof->>'stars')::int;
      if attempt.seed is distinct from (p_proof->>'seed')::integer or won is null
        or score is null or score not between 0 and 3 or won is distinct from (score>0)
        or meters is null or meters not between 0 and 30000 or collected is null or collected not between 0 and 30000
        or duration is null or duration not between 0 and 600
        or (won and duration<8) or extract(epoch from ts-attempt.started_at)+0.85<duration then
        return response||jsonb_build_object('ok',false,'code','verification');
      end if;
      player.records:=player.records||jsonb_build_object(p_stage::text,greatest(meters,(player.records->>p_stage::text)::int));
      bonus_xp:=score*100;
      bonus_gold:=case score when 1 then 25 when 2 then 50 when 3 then 100 else 0 end;
      if won then
        select gold into current_gold from public.students where id=p_actor and status='approved' and frozen_at is null for update;
        if not found then raise exception 'Account unavailable'; end if;
        select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
        if v is null or jsonb_typeof(v)<>'object' then raise exception 'Student progress required'; end if;
        insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'arcade:rush:'||p_run::text,'rush',0,'{}'::integer[],bonus_xp,bonus_gold);
        ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,
          coalesce((v->>'guncelleme')::bigint,0)+1,coalesce((v->>'dmRewardVersion')::bigint,0)+1);
        weekxp:=case when v#>>'{lig,hafta}'=wk then coalesce((v#>>'{lig,xp}')::numeric,0) else 0 end;
        v:=v||jsonb_build_object(
          'totalXp',coalesce((v->>'totalXp')::numeric,0)+bonus_xp,
          'altin',coalesce((v->>'altin')::numeric,current_gold,0)+bonus_gold,
          'dmRewardVersion',ver,'guncelleme',ver,'dmProgressProtocol',1,
          'log',coalesce(v->'log','{}')||jsonb_build_object(dk,coalesce((v#>>array['log',dk])::numeric,0)+bonus_xp),
          'lig',coalesce(v->'lig','{}')||jsonb_build_object('hafta',wk,'xp',weekxp+bonus_xp),
          'xpGun',case when v#>>'{xpGun,tarih}'=dk then (v->'xpGun')||jsonb_build_object('xp',coalesce((v#>>'{xpGun,xp}')::numeric,0)+bonus_xp)
            else jsonb_build_object('tarih',dk,'xp',bonus_xp) end);
        update public.extra_data set value=v,updated_at=ts where student_id=p_actor and key_name='yo' returning value into v;
        if (v->>'dmRewardVersion')::bigint is distinct from ver then raise exception 'Progress changed';end if;
        update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric),gold=(v->>'altin')::numeric where id=p_actor;
        previous:=player.bests->p_stage::text;
        player.bests:=player.bests||jsonb_build_object(p_stage::text,jsonb_build_object(
          'score',greatest(score,coalesce((previous->>'score')::int,0)),
          'time',round(least(duration,(previous->>'time')::numeric),3)));
      end if;
      paid:=jsonb_build_object('won',won,'stars',score,'xp',bonus_xp,'gold',bonus_gold,'run',p_run);
      update dm_private.rush_runs set receipt=paid where student_id=p_actor and run_id=p_run;
      update dm_private.rush_profiles set xp=xp+bonus_xp,gold=gold+bonus_gold,
        wallet=wallet+collected,records=player.records,bests=player.bests,active_run=null,selected=least(20,p_stage+won::int)
        where student_id=p_actor returning * into player;
    end if;
    response:=response||jsonb_build_object('receipt',paid,'yo',case when (paid->>'won')::boolean then v end);
  end if;
  return response||jsonb_build_object(
    'remaining',case when cap is not null then greatest(0,cap-used) end,
    'wallet',coalesce(player.wallet,0),'owned',coalesce(player.owned,array[0]),'skin',coalesce(player.skin,0),
    'records',coalesce(player.records,'{}'),'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$
; 
revoke all on function public.dm_rush_play(uuid,text,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.dm_rush_play(uuid,text,uuid,integer,jsonb) to service_role;
do $migration$
declare src text;
begin
 select pg_get_functiondef('dm_private.personal_ad_access(uuid,text)'::regprocedure) into src;
 if position('when ''kristal''' in src)=0 then raise exception 'Unexpected access schema';end if;
 execute replace(src,'when ''kristal''','when ''rush'' then a:=public.dm_rush_play(actor,''status'',null,null,null);
 when ''kristal''');
 select pg_get_functiondef('public.dm_premium_ad_offer(uuid,text,text,uuid)'::regprocedure) into src;
 if position('''kristal'',''okcu''' in src)=0 then raise exception 'Unexpected offer schema';end if;
 execute replace(src,'''kristal'',''okcu''','''kristal'',''rush'',''okcu''');
 select pg_get_constraintdef(oid) into strict src from pg_constraint where conname='premium_offers_game_check' and conrelid='dm_ad_rewards.premium_offers'::regclass;
 if position('''kristal''::text' in src)=0 then raise exception 'Unexpected games';end if;
 alter table dm_ad_rewards.premium_offers drop constraint premium_offers_game_check;
 execute 'alter table dm_ad_rewards.premium_offers add constraint premium_offers_game_check '||replace(src,'''kristal''::text','''kristal''::text, ''rush''::text');
end $migration$;
