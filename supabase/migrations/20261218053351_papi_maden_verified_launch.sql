-- Papi Kristal Madeni. Only the server-side session and replay verifier can call this RPC.
create table dm_private.maden_launch (
  singleton boolean primary key default true check(singleton),
  starts_at timestamptz not null default clock_timestamp()
);
create table dm_private.maden_profiles (
  student_id uuid primary key references public.students(id) on delete cascade,
  today date not null, plays integer not null default 0 check(plays between 0 and 3),
  selected integer not null default 1 check(selected between 1 and 50),
  bests jsonb not null default '{}',
  xp bigint not null default 0, gold bigint not null default 0,
  active_run uuid
);
create table dm_private.maden_runs (
  student_id uuid references dm_private.maden_profiles(student_id) on delete cascade,
  run_id uuid not null, stage integer not null check(stage between 1 and 50),
  seed integer not null, started_at timestamptz not null default clock_timestamp(),
  receipt jsonb,
  primary key(student_id,run_id)
);
alter table dm_private.maden_launch enable row level security;
alter table dm_private.maden_profiles enable row level security;
alter table dm_private.maden_runs enable row level security;
revoke all on dm_private.maden_launch,dm_private.maden_profiles,dm_private.maden_runs from public,anon,authenticated;
grant select on dm_private.maden_launch to service_role;
grant select,insert,update on dm_private.maden_profiles,dm_private.maden_runs to service_role;

-- One eligible personal best per student per mine stage, across all days.
create table dm_private.maden_leaders(
 student_id uuid not null references public.students(id) on delete cascade,
 stage integer not null check(stage between 1 and 50),
 stars smallint not null check(stars between 1 and 3),
 ticks int not null check(ticks between 1 and 10800),
 achieved_at timestamptz not null default clock_timestamp(),
 primary key(student_id,stage)
);
alter table dm_private.maden_leaders enable row level security;
revoke all on dm_private.maden_leaders from public,anon,authenticated;
grant select,insert,update on dm_private.maden_leaders to service_role;
create index maden_stage_top_five on dm_private.maden_leaders(stage,stars desc,ticks,achieved_at,student_id);

create or replace function public.dm_maden_play(p_actor uuid,p_op text,p_run uuid,p_stage integer,p_proof jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $maden$
declare
  ts timestamptz:=clock_timestamp();
  local_day date:=(ts at time zone 'Europe/Istanbul')::date;
  dk text:=to_char(local_day,'YYYY-MM-DD');
  wk text:=to_char(local_day,'IYYY')||'-H'||extract(week from local_day)::int;
  opens timestamptz;
  plan text; cap int; used int;
  player dm_private.maden_profiles%rowtype;
  attempt dm_private.maden_runs%rowtype;
  response jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
  score int; coins int; hits int; duration numeric; won boolean;
  bonus_xp int; bonus_gold int; ver bigint; weekxp numeric;
begin
  select starts_at + interval '360 hours' into opens from dm_private.maden_launch where singleton;
  if opens is null then return jsonb_build_object('ok',false,'code','offline'); end if;
  if p_op='clock' then return jsonb_build_object('ok',true,'launchAt',opens,'serverNow',ts);end if;
  if p_actor is null or p_op not in ('status','start','finish') or p_op is null or
     (p_op<>'status' and (p_run is null or p_stage is null or p_stage not between 1 and 50)) then
    return jsonb_build_object('ok',false,'code','bad_request');
  end if;
  if not exists(select 1 from public.students where id=p_actor and status='approved' and role='student'
     and frozen_at is null and username<>'dijimedu_demo')
     or exists(select 1 from public.teacher_portal_guests where student_id=p_actor) then
    return jsonb_build_object('ok',false,'code','account');
  end if;
  plan:=public.dm_plan(p_actor,'student');
  cap:=case plan when 'premium_pro' then null when 'pro' then 3 else 1 end;
  response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk);
  if ts<opens and plan is distinct from 'premium_pro' and p_op<>'finish' then
    return response||jsonb_build_object('ok',false,'code','early');
  end if;
  if p_op='start' then
    insert into dm_private.maden_profiles(student_id,today) values(p_actor,local_day)
      on conflict(student_id) do nothing;
  end if;
  if p_op='status' then
    select * into player from dm_private.maden_profiles where student_id=p_actor;
  else
    select * into player from dm_private.maden_profiles where student_id=p_actor for update;
    if not found then return response||jsonb_build_object('ok',false,'code','no_run'); end if;
  end if;
  used:=case when player.today=local_day then player.plays else 0 end;
  if p_op<>'status' then
    select * into attempt from dm_private.maden_runs where student_id=p_actor and run_id=p_run;
    if found and attempt.stage<>p_stage then return response||jsonb_build_object('ok',false,'code','wrong_run'); end if;
  end if;
  if p_op='start' then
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
      insert into dm_private.maden_runs(student_id,run_id,stage,seed)
      values(p_actor,p_run,p_stage,floor(random()*2147483646)::integer+1) returning * into attempt;
      update dm_private.maden_profiles set today=local_day,plays=used,selected=p_stage,active_run=p_run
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
      coins:=(p_proof->>'coins')::int; hits:=(p_proof->>'hits')::int;
      duration:=(p_proof->>'ticks')::numeric/60;
      won:=(p_proof->>'won')::boolean;
      if attempt.seed is distinct from (p_proof->>'seed')::integer
        or coins is null or coins not between 0 and 600 or hits is null or hits not between 0 and 25 or won is null
        or duration is null or duration not between 0 and 120
        or (won and duration<8) or extract(epoch from ts-attempt.started_at)+0.85<duration then
        return response||jsonb_build_object('ok',false,'code','verification');
      end if;
      score:=case when won then 1+(coins>=16+floor(p_stage*0.45))::int+(hits=0)::int else 0 end;
      bonus_xp:=score*100;
      bonus_gold:=case score when 1 then 25 when 2 then 50 when 3 then 100 else 0 end;
      if won then
        select gold into current_gold from public.students where id=p_actor and status='approved' and frozen_at is null for update;
        if not found then raise exception 'Account unavailable'; end if;
        select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
        if v is null or jsonb_typeof(v)<>'object' then raise exception 'Student progress required'; end if;
        insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'arcade:maden:'||p_run::text,'maden',0,'{}'::integer[],bonus_xp,bonus_gold);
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
        insert into dm_private.maden_leaders as b(student_id,stage,stars,ticks,achieved_at)
        values(p_actor,p_stage,score,(p_proof->>'ticks')::int,ts)
        on conflict(student_id,stage) do update set
          stars=excluded.stars,ticks=excluded.ticks,achieved_at=excluded.achieved_at
        where excluded.stars>b.stars or (excluded.stars=b.stars and excluded.ticks<b.ticks);
        previous:=player.bests->p_stage::text;
        player.bests:=player.bests||jsonb_build_object(p_stage::text,jsonb_build_object(
          'score',greatest(score,coalesce((previous->>'score')::int,0)),
          'time',round(least(duration,(previous->>'time')::numeric),3)));
      end if;
      paid:=jsonb_build_object('won',won,'stars',score,'xp',bonus_xp,'gold',bonus_gold,'run',p_run);
      update dm_private.maden_runs set receipt=paid where student_id=p_actor and run_id=p_run;
      update dm_private.maden_profiles set xp=xp+bonus_xp,gold=gold+bonus_gold,
        bests=player.bests,active_run=null,selected=least(50,p_stage+won::int)
        where student_id=p_actor returning * into player;
    end if;
    response:=response||jsonb_build_object('receipt',paid,'yo',case when (paid->>'won')::boolean then v end);
    response:=response||jsonb_build_object('leaders',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'name',case when q.username~'@|[[:digit:]]{7,}|[[:space:]]' then 'Madenci' else left(q.username,24) end,
        'me',q.student_id=p_actor,'stars',q.stars,'seconds',round(q.ticks/60.0,2))
        order by q.stars desc,q.ticks,q.achieved_at,q.student_id),'[]'::jsonb)
      from (select b.student_id,s.username,b.stars,b.ticks,b.achieved_at
        from dm_private.maden_leaders b join public.students s on s.id=b.student_id
        where b.stage=p_stage and s.status='approved' and s.role='student' and s.frozen_at is null and s.username<>'dijimedu_demo'
        order by b.stars desc,b.ticks,b.achieved_at,b.student_id limit 5) q));

  end if;
  return response||jsonb_build_object(
    'remaining',case when cap is not null then greatest(0,cap-used) end,
    'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$maden$;
revoke all on function public.dm_maden_play(uuid,text,uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.dm_maden_play(uuid,text,uuid,integer,jsonb) to service_role;
notify pgrst,'reload schema';

insert into dm_private.maden_launch(starts_at) values(date_trunc('minute',clock_timestamp()));
