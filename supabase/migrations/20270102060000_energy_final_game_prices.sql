-- Correct final energy prices and premium access; rollout stays opt-in.
CREATE OR REPLACE FUNCTION public.dm_zirve_play(p_actor uuid, p_op text, p_run uuid, p_stage integer, p_proof jsonb)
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
  plan text; cap int; used int; charge jsonb; energy_mode boolean;
  player dm_private.zirve_profiles%rowtype;
  attempt dm_private.zirve_runs%rowtype;
  response jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
  score int; coins int; hits int; duration numeric; won boolean;
  bonus_xp int; bonus_gold int; ver bigint; weekxp numeric;
begin
  select starts_at + interval '168 hours' into opens from dm_private.zirve_launch where singleton;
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
  energy_mode:=dm_private.energy_v2_enabled(p_actor);
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'zirve',local_day); end if; 
 if energy_mode then cap:=null;end if;
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk)||case when energy_mode then jsonb_build_object('energyMode',true,'cost',15) else '{}'::jsonb end;
  if ts<opens and plan is distinct from 'premium_pro' and p_op<>'finish' then
    return response||jsonb_build_object('ok',false,'code','early');
  end if;
  if p_op='start' then
    insert into dm_private.zirve_profiles(student_id,today) values(p_actor,local_day)
      on conflict(student_id) do nothing;
  end if;
  if p_op='status' then
    select * into player from dm_private.zirve_profiles where student_id=p_actor;
  else
    select * into player from dm_private.zirve_profiles where student_id=p_actor for update;
    if not found then return response||jsonb_build_object('ok',false,'code','no_run'); end if;
  end if;
  used:=case when player.today=local_day then player.plays else 0 end;
  if p_op<>'status' then
    select * into attempt from dm_private.zirve_runs where student_id=p_actor and run_id=p_run;
    if found and attempt.stage<>p_stage then return response||jsonb_build_object('ok',false,'code','wrong_run'); end if;
  end if;
  if p_op='start' then
    if attempt.run_id is not null then
      if player.active_run is distinct from p_run or attempt.receipt is not null or ts-attempt.started_at>interval '3 hours' then
        return response||jsonb_build_object('ok',false,'code','closed');
      end if;
    else
      if cap is not null and used>=cap then
        return response||jsonb_build_object('ok',false,'code','limit','remaining',0);
      end if;
      if energy_mode then
        charge:=public.dm_energy_v2_spend(p_actor,md5('zirve:'||p_run)::uuid,'formerly_limited_game');
        if not coalesce((charge->>'ok')::boolean,false) then return response||charge||jsonb_build_object('ok',false,'code','energy','remaining',0,'message','Oynamak için 15 enerji gerekli.');end if;
        response:=response||charge;
      elsif cap is not null then used:=used+1;end if;
      insert into dm_private.zirve_runs(student_id,run_id,stage,seed)
      values(p_actor,p_run,p_stage,floor(random()*2147483646)::integer+1) returning * into attempt;
      update dm_private.zirve_profiles set today=local_day,plays=used,selected=p_stage,active_run=p_run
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
      duration:=(p_proof->>'ticks')::numeric/90;
      won:=(p_proof->>'won')::boolean;
      if attempt.seed is distinct from (p_proof->>'seed')::integer
        or coins is null or coins not between 0 and 600 or hits is null or hits not between 0 and 8 or won is null
        or duration is null or duration not between 0 and 120
        or (won and duration<14) or extract(epoch from ts-attempt.started_at)+0.85<duration then
        return response||jsonb_build_object('ok',false,'code','verification');
      end if;
      score:=case when won then 1+(coins>=8+floor(p_stage*0.29))::int+(hits=0)::int else 0 end;
      bonus_xp:=score*100;
      bonus_gold:=case score when 1 then 25 when 2 then 50 when 3 then 100 else 0 end;
      if won then
        select gold into current_gold from public.students where id=p_actor and status='approved' and frozen_at is null for update;
        if not found then raise exception 'Account unavailable'; end if;
        select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
        if v is null or jsonb_typeof(v)<>'object' then raise exception 'Student progress required'; end if;
        insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'arcade:zirve:'||p_run::text,'zirve',0,'{}'::integer[],bonus_xp,bonus_gold);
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
        insert into dm_private.zirve_leaders as b(student_id,stage,stars,ticks,achieved_at)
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
      update dm_private.zirve_runs set receipt=paid where student_id=p_actor and run_id=p_run;
      update dm_private.zirve_profiles set xp=xp+bonus_xp,gold=gold+bonus_gold,
        bests=player.bests,active_run=null,selected=least(50,p_stage+won::int)
        where student_id=p_actor returning * into player;
    end if;
    response:=response||jsonb_build_object('receipt',paid,'yo',case when (paid->>'won')::boolean then v end);
    response:=response||jsonb_build_object('leaders',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'name',case when q.username~'@|[[:digit:]]{7,}|[[:space:]]' then 'Kayakçı' else left(q.username,24) end,
        'me',q.student_id=p_actor,'stars',q.stars,'seconds',round(q.ticks/90.0,2))
        order by q.stars desc,q.ticks,q.achieved_at,q.student_id),'[]'::jsonb)
      from (select b.student_id,s.username,b.stars,b.ticks,b.achieved_at
        from dm_private.zirve_leaders b join public.students s on s.id=b.student_id
        where b.stage=p_stage and s.status='approved' and s.role='student' and s.frozen_at is null and s.username<>'dijimedu_demo'
        order by b.stars desc,b.ticks,b.achieved_at,b.student_id limit 5) q));

  end if;
  return response||jsonb_build_object(
    'remaining',case when energy_mode then dm_private.energy_v2_remaining(p_actor,15) when cap is not null then greatest(0,cap-used) end,
    'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$;

CREATE OR REPLACE FUNCTION public.dm_maden_play(p_actor uuid, p_op text, p_run uuid, p_stage integer, p_proof jsonb)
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
  plan text; cap int; used int; charge jsonb; energy_mode boolean;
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
  energy_mode:=dm_private.energy_v2_enabled(p_actor);
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'maden',local_day); end if; 
 if energy_mode then cap:=null;end if;
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk)||case when energy_mode then jsonb_build_object('energyMode',true,'cost',15) else '{}'::jsonb end;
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
      if energy_mode then
        charge:=public.dm_energy_v2_spend(p_actor,md5('maden:'||p_run)::uuid,'formerly_limited_game');
        if not coalesce((charge->>'ok')::boolean,false) then return response||charge||jsonb_build_object('ok',false,'code','energy','remaining',0,'message','Oynamak için 15 enerji gerekli.');end if;
        response:=response||charge;
      elsif cap is not null then used:=used+1;end if;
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
    'remaining',case when energy_mode then dm_private.energy_v2_remaining(p_actor,15) when cap is not null then greatest(0,cap-used) end,
    'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$;

CREATE OR REPLACE FUNCTION public.dm_okcu_play(p_actor uuid, p_op text, p_run uuid, p_stage integer, p_proof jsonb)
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
  plan text; cap int; used int; charge jsonb; energy_mode boolean;
  player dm_private.okcu_profiles%rowtype;
  attempt dm_private.okcu_runs%rowtype;
  response jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
  score int; health int; duration numeric; won boolean;
  bonus_xp int; bonus_gold int; ver bigint; weekxp numeric;
begin
  select starts_at + interval '600 hours' into opens from dm_private.okcu_launch where singleton;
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
  energy_mode:=dm_private.energy_v2_enabled(p_actor);
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'okcu',local_day); end if; 
 if energy_mode then cap:=null;end if;
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk)||case when energy_mode then jsonb_build_object('energyMode',true,'cost',15) else '{}'::jsonb end;
  if ts<opens then
    return response||jsonb_build_object('ok',false,'code','early');
  end if;
  if p_op='start' then
    insert into dm_private.okcu_profiles(student_id,today) values(p_actor,local_day)
      on conflict(student_id) do nothing;
  end if;
  if p_op='status' then
    select * into player from dm_private.okcu_profiles where student_id=p_actor;
  else
    select * into player from dm_private.okcu_profiles where student_id=p_actor for update;
    if not found then return response||jsonb_build_object('ok',false,'code','no_run'); end if;
  end if;
  used:=case when player.today=local_day then player.plays else 0 end;
  if p_op<>'status' then
    select * into attempt from dm_private.okcu_runs where student_id=p_actor and run_id=p_run;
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
      if energy_mode then
        charge:=public.dm_energy_v2_spend(p_actor,md5('okcu:'||p_run)::uuid,'formerly_limited_game');
        if not coalesce((charge->>'ok')::boolean,false) then return response||charge||jsonb_build_object('ok',false,'code','energy','remaining',0,'message','Oynamak için 15 enerji gerekli.');end if;
        response:=response||charge;
      elsif cap is not null then used:=used+1;end if;
      insert into dm_private.okcu_runs(student_id,run_id,stage,seed)
      values(p_actor,p_run,p_stage,floor(random()*2147483646)::integer+1) returning * into attempt;
      update dm_private.okcu_profiles set today=local_day,plays=used,selected=p_stage,active_run=p_run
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
      health:=(p_proof->>'life')::int;
      duration:=(p_proof->>'ticks')::numeric/30;
      won:=(p_proof->>'won')::boolean;
      if attempt.seed is distinct from (p_proof->>'seed')::integer
        or health is null or health not between 0 and 10 or won is distinct from (health>0) or won is null
        or duration is null or duration not between 0 and 10800
        or (won and duration<0.45) or extract(epoch from ts-attempt.started_at)+0.85<duration then
        return response||jsonb_build_object('ok',false,'code','verification');
      end if;
      score:=case when won then 1+(health>=6)::int+(health=10)::int else 0 end;
      bonus_xp:=score*100;
      bonus_gold:=case score when 1 then 25 when 2 then 50 when 3 then 100 else 0 end;
      if won then
        select gold into current_gold from public.students where id=p_actor and status='approved' and frozen_at is null for update;
        if not found then raise exception 'Account unavailable'; end if;
        select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
        if v is null or jsonb_typeof(v)<>'object' then raise exception 'Student progress required'; end if;
        insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'arcade:okcu:'||p_run::text,'okcu',0,'{}'::integer[],bonus_xp,bonus_gold);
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
        insert into dm_private.okcu_leaders as b(student_id,stage,stars,ticks,achieved_at)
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
      update dm_private.okcu_runs set receipt=paid where student_id=p_actor and run_id=p_run;
      update dm_private.okcu_profiles set xp=xp+bonus_xp,gold=gold+bonus_gold,
        bests=player.bests,active_run=null,selected=least(50,p_stage+won::int)
        where student_id=p_actor returning * into player;
    end if;
    response:=response||jsonb_build_object('receipt',paid,'yo',case when (paid->>'won')::boolean then v end);
    response:=response||jsonb_build_object('leaders',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'name',case when q.username~'@|[[:digit:]]{7,}|[[:space:]]' then 'Oyuncu' else left(q.username,24) end,
        'me',q.student_id=p_actor,'stars',q.stars,'seconds',round(q.ticks/30.0,2))
        order by q.stars desc,q.ticks,q.achieved_at,q.student_id),'[]'::jsonb)
      from (select b.student_id,s.username,b.stars,b.ticks,b.achieved_at
        from dm_private.okcu_leaders b join public.students s on s.id=b.student_id
        where b.stage=p_stage and s.status='approved' and s.role='student' and s.frozen_at is null and s.username<>'dijimedu_demo'
        order by b.stars desc,b.ticks,b.achieved_at,b.student_id limit 5) q));

  end if;
  return response||jsonb_build_object(
    'remaining',case when energy_mode then dm_private.energy_v2_remaining(p_actor,15) when cap is not null then greatest(0,cap-used) end,
    'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$;

CREATE OR REPLACE FUNCTION public.dm_kristal_play(p_actor uuid, p_op text, p_run uuid, p_stage integer, p_proof jsonb)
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
  plan text; cap int; used int; charge jsonb; energy_mode boolean;
  player dm_private.kristal_profiles%rowtype;
  attempt dm_private.kristal_runs%rowtype;
  response jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
  score int; health int; duration numeric; won boolean;
  bonus_xp int; bonus_gold int; ver bigint; weekxp numeric;
begin
  select starts_at + interval '480 hours' into opens from dm_private.kristal_launch where singleton;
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
  energy_mode:=dm_private.energy_v2_enabled(p_actor);
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'kristal',local_day); end if; 
 if energy_mode then cap:=null;end if;
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk)||case when energy_mode then jsonb_build_object('energyMode',true,'cost',15) else '{}'::jsonb end;
  if ts<opens and plan is distinct from 'premium_pro' and p_op<>'finish' then
    return response||jsonb_build_object('ok',false,'code','early');
  end if;
  if p_op='start' then
    insert into dm_private.kristal_profiles(student_id,today) values(p_actor,local_day)
      on conflict(student_id) do nothing;
  end if;
  if p_op='status' then
    select * into player from dm_private.kristal_profiles where student_id=p_actor;
  else
    select * into player from dm_private.kristal_profiles where student_id=p_actor for update;
    if not found then return response||jsonb_build_object('ok',false,'code','no_run'); end if;
  end if;
  used:=case when player.today=local_day then player.plays else 0 end;
  if p_op<>'status' then
    select * into attempt from dm_private.kristal_runs where student_id=p_actor and run_id=p_run;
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
      if energy_mode then
        charge:=public.dm_energy_v2_spend(p_actor,md5('kristal:'||p_run)::uuid,'formerly_limited_game');
        if not coalesce((charge->>'ok')::boolean,false) then return response||charge||jsonb_build_object('ok',false,'code','energy','remaining',0,'message','Oynamak için 15 enerji gerekli.');end if;
        response:=response||charge;
      elsif cap is not null then used:=used+1;end if;
      insert into dm_private.kristal_runs(student_id,run_id,stage,seed)
      values(p_actor,p_run,p_stage,floor(random()*2147483646)::integer+1) returning * into attempt;
      update dm_private.kristal_profiles set today=local_day,plays=used,selected=p_stage,active_run=p_run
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
      health:=(p_proof->>'life')::int;
      duration:=(p_proof->>'ticks')::numeric/30;
      won:=(p_proof->>'won')::boolean;
      if attempt.seed is distinct from (p_proof->>'seed')::integer
        or health is null or health not between 0 and 10 or won is distinct from (health>0) or won is null
        or duration is null or duration not between 0 and 600
        or (won and duration<8) or extract(epoch from ts-attempt.started_at)+0.85<duration/2 then
        return response||jsonb_build_object('ok',false,'code','verification');
      end if;
      score:=case when won then 1+(health>=6)::int+(health=10)::int else 0 end;
      bonus_xp:=score*100;
      bonus_gold:=case score when 1 then 25 when 2 then 50 when 3 then 100 else 0 end;
      if won then
        select gold into current_gold from public.students where id=p_actor and status='approved' and frozen_at is null for update;
        if not found then raise exception 'Account unavailable'; end if;
        select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
        if v is null or jsonb_typeof(v)<>'object' then raise exception 'Student progress required'; end if;
        insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'arcade:kristal:'||p_run::text,'kristal',0,'{}'::integer[],bonus_xp,bonus_gold);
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
        insert into dm_private.kristal_leaders as b(student_id,stage,stars,ticks,achieved_at)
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
      update dm_private.kristal_runs set receipt=paid where student_id=p_actor and run_id=p_run;
      update dm_private.kristal_profiles set xp=xp+bonus_xp,gold=gold+bonus_gold,
        bests=player.bests,active_run=null,selected=least(50,p_stage+won::int)
        where student_id=p_actor returning * into player;
    end if;
    response:=response||jsonb_build_object('receipt',paid,'yo',case when (paid->>'won')::boolean then v end);
    response:=response||jsonb_build_object('leaders',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'name',case when q.username~'@|[[:digit:]]{7,}|[[:space:]]' then 'Oyuncu' else left(q.username,24) end,
        'me',q.student_id=p_actor,'stars',q.stars,'seconds',round(q.ticks/30.0,2))
        order by q.stars desc,q.ticks,q.achieved_at,q.student_id),'[]'::jsonb)
      from (select b.student_id,s.username,b.stars,b.ticks,b.achieved_at
        from dm_private.kristal_leaders b join public.students s on s.id=b.student_id
        where b.stage=p_stage and s.status='approved' and s.role='student' and s.frozen_at is null and s.username<>'dijimedu_demo'
        order by b.stars desc,b.ticks,b.achieved_at,b.student_id limit 5) q));

  end if;
  return response||jsonb_build_object(
    'remaining',case when energy_mode then dm_private.energy_v2_remaining(p_actor,15) when cap is not null then greatest(0,cap-used) end,
    'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$;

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
  plan text; cap int; used int; charge jsonb; energy_mode boolean;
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
  energy_mode:=dm_private.energy_v2_enabled(p_actor);
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'rush',local_day); end if; 
 if energy_mode then cap:=null;end if;
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk)||case when energy_mode then jsonb_build_object('energyMode',true,'cost',15) else '{}'::jsonb end;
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
      if energy_mode then
        charge:=public.dm_energy_v2_spend(p_actor,md5('rush:'||p_run)::uuid,'formerly_limited_game');
        if not coalesce((charge->>'ok')::boolean,false) then return response||charge||jsonb_build_object('ok',false,'code','energy','remaining',0,'message','Oynamak için 15 enerji gerekli.');end if;
        response:=response||charge;
      elsif cap is not null then used:=used+1;end if;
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
      if meters>0 then
        insert into dm_private.rush_leaders as b(student_id,stage,meters,achieved_at)
        values(p_actor,p_stage,meters,ts)
        on conflict(student_id,stage) do update set meters=excluded.meters,achieved_at=excluded.achieved_at
        where excluded.meters>b.meters;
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
    response:=response||jsonb_build_object('leaders',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'name',case when q.username~'@|[[:digit:]]{7,}|[[:space:]]' then 'Oyuncu' else left(q.username,24) end,
        'me',q.student_id=p_actor,'meters',q.meters)
        order by q.meters desc,q.achieved_at,q.student_id),'[]'::jsonb)
      from (select b.student_id,s.username,b.meters,b.achieved_at
        from dm_private.rush_leaders b join public.students s on s.id=b.student_id
        where b.stage=p_stage and s.status='approved' and s.role='student' and s.frozen_at is null and s.username<>'dijimedu_demo'
        order by b.meters desc,b.achieved_at,b.student_id limit 5) q));
    response:=response||jsonb_build_object('receipt',paid,'yo',case when (paid->>'won')::boolean then v end);
  end if;
  return response||jsonb_build_object(
    'remaining',case when energy_mode then dm_private.energy_v2_remaining(p_actor,15) when cap is not null then greatest(0,cap-used) end,
    'wallet',coalesce(player.wallet,0),'owned',coalesce(player.owned,array[0]),'skin',coalesce(player.skin,0),
    'records',coalesce(player.records,'{}'),'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$;

CREATE OR REPLACE FUNCTION public.dm_kusatma_play(p_actor uuid, p_op text, p_run uuid DEFAULT NULL::uuid, p_rev integer DEFAULT NULL::integer, p_state jsonb DEFAULT NULL::jsonb, p_result text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 r public.dm_kusatma; today date; plan text; quota int; used int; stage_no int;
 reply jsonb; v jsonb; version bigint; local_now timestamp:=now() at time zone 'Europe/Istanbul';
 day_key text:=to_char(local_now,'YYYY-MM-DD');
 week_key text:=to_char(local_now,'IYYY')||'-H'||extract(week from local_now)::int;
 week_xp numeric; charge jsonb; energy_mode boolean;
begin
 if now()<timestamptz '2027-01-12 00:30:00+03' then
   return jsonb_build_object('ok',false,'message','Lansman 12 Ocak 2027 saat 00.30’da.');
 end if;
 perform 1 from public.students where id=p_actor and status='approved' and role='student'
 and frozen_at is null and username<>'dijimedu_demo'
 and not exists(select 1 from public.teacher_portal_guests g where g.student_id=p_actor) for update;
 if not found then raise exception 'Student required'; end if;
 select * into r from public.dm_kusatma where student_id=p_actor for update;
 today:=local_now::date;
 plan:=public.dm_plan(p_actor,'student');
 energy_mode:=dm_private.energy_v2_enabled(p_actor);
 quota:=case plan when 'premium_pro' then null when 'pro' then 2 else 1 end;
 if plan='free' then quota:=quota+dm_private.personal_ad_credits(p_actor,'kusatma',today); end if;
 if energy_mode then quota:=null;end if;
 used:=case when r.day_key=today then r.plays else 0 end;
 stage_no:=coalesce(r.stage,1);
 if p_op='start' and (r.run is null or (r.result is not null and r.run<>p_run)) then
   if used>=quota then return jsonb_build_object('ok',false,'message','Günlük hakkın doldu. Yarın tekrar gel.'); end if;
   if p_rev is distinct from stage_no or p_run is null or p_state is null then raise exception 'Stage changed'; end if;
   if energy_mode then
    charge:=public.dm_energy_v2_spend(p_actor,md5('kusatma:'||p_run)::uuid,'formerly_limited_game');
    if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('ok',false,'code','energy','message','Oynamak için 15 enerji gerekli.','energyMode',true,'remaining',0,'cost',15);end if;
   end if;
   used:=used+1;
   insert into public.dm_kusatma values(p_actor,today,used,stage_no,p_run,clock_timestamp(),0,p_state,null)
   on conflict(student_id) do update set day_key=excluded.day_key,plays=excluded.plays,
    run=excluded.run,started=excluded.started,revision=0,state=excluded.state,result=null returning * into r;
 elsif p_op='save' then
   if r.run is distinct from p_run or r.run is null then raise exception 'Run changed'; end if;
   if r.result is null and r.revision=p_rev then
     if p_result='win' then
       insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
       values(p_actor,'arcade:kusatma:'||r.run::text,'kusatma',r.stage,'{}',300,50);
       insert into public.extra_data(student_id,key_name,value)
        select id,'yo',jsonb_build_object('totalXp',coalesce(xp,0),'altin',coalesce(gold,0))
        from public.students where id=p_actor on conflict(student_id,key_name) do nothing;
       select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
       version:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,
         coalesce((v->>'guncelleme')::bigint,0)+1,coalesce((v->>'dmRewardVersion')::bigint,0)+1);
       v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+300,
          'altin',coalesce((v->>'altin')::numeric,0)+50,'guncelleme',version,'dmRewardVersion',version,'dmProgressProtocol',1);
       v:=jsonb_set(v,'{xpGun}',jsonb_build_object('tarih',day_key,'xp',300+
         case when v#>>'{xpGun,tarih}'=day_key then coalesce((v#>>'{xpGun,xp}')::numeric,0) else 0 end));
       v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
       v:=jsonb_set(v,array['log',day_key],to_jsonb(coalesce((v#>>array['log',day_key])::numeric,0)+300));
       week_xp:=case when v#>>'{lig,hafta}'=week_key then coalesce((v#>>'{lig,xp}')::numeric,0) else 0 end;
       v:=jsonb_set(v,'{lig}',coalesce(v->'lig','{}')||jsonb_build_object('hafta',week_key,'xp',week_xp+300));
       update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
       update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric),gold=(v->>'altin')::numeric where id=p_actor;
       stage_no:=least(10,stage_no+1);
     end if;
     update public.dm_kusatma set state=p_state,revision=revision+1,result=p_result,stage=stage_no
      where student_id=p_actor returning * into r;
   end if;
 end if;
 reply:=jsonb_build_object('ok',true,'stage',stage_no,'quota',quota,'used',used,'plan',plan);
 if energy_mode then reply:=reply||jsonb_build_object('energyMode',true,'cost',15,'remaining',dm_private.energy_v2_remaining(p_actor,15),'energy',(select energy from public.students where id=p_actor),'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=p_actor),0));end if;
 if r.run is not null and (r.result is null or r.run=p_run) then
   if r.result='win' and v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo'; end if;
   return reply||jsonb_build_object('run',r.run,'state',r.state,'rev',r.revision,'result',r.result,'yo',v,
     'tick',least(1800,greatest(0,floor(extract(epoch from clock_timestamp()-r.started)*20))));
 end if;
 return reply;
end;
$function$;

CREATE OR REPLACE FUNCTION public.dm_kingdom_play(p_actor uuid, p_op text, p_run uuid, p_stage integer, p_proof jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 ts timestamptz:=clock_timestamp();
 opens timestamptz:='2027-01-25 14:00:00+03';
 local_day date:=(ts at time zone 'Europe/Istanbul')::date;
 dk text:=to_char(local_day,'YYYY-MM-DD');
 wk text:=to_char(local_day,'IYYY')||'-H'||extract(week from local_day)::int;
 player dm_private.kingdom_progress%rowtype; energy_mode boolean; charge jsonb; new_run uuid;
 v jsonb; current_gold numeric; bonus_xp int:=300; bonus_gold int:=50; ver bigint; weekxp numeric;
begin
 if p_op='clock' then return jsonb_build_object('ok',true,'launchAt',opens,'serverNow',ts); end if;
 if ts<opens then return jsonb_build_object('ok',false,'code','early','launchAt',opens,'serverNow',ts);end if;
 if p_actor is null or not exists(select from public.students where id=p_actor and status='approved' and role='student' and frozen_at is null and username<>'dijimedu_demo') or exists(select from public.teacher_portal_guests where student_id=p_actor) then return jsonb_build_object('ok',false,'code','account');end if;
 energy_mode:=dm_private.energy_v2_enabled(p_actor);
 if not energy_mode and public.dm_plan(p_actor,'student') is distinct from 'premium_pro' then return jsonb_build_object('ok',false,'code','premium');end if;
 insert into dm_private.kingdom_progress(student_id) values(p_actor) on conflict do nothing;
 select * into strict player from dm_private.kingdom_progress where student_id=p_actor for update;
 if p_op in ('start','open') then
  if energy_mode then
   -- A client-generated UUID identifies one start request; an open resumes
   -- an existing unfinished round. No duplicate energy on a response retry.
   if p_op='open' and player.active is not null and player.started_at>ts-interval '3 hours' then
    return jsonb_build_object('ok',true,'stage',player.stage,'run',player.active,'diamonds',player.diamonds,'energyMode',true,'cost',15,'remaining',dm_private.energy_v2_remaining(p_actor,15));
   end if;
   if p_run is null then return jsonb_build_object('ok',false,'code','upgrade');end if;
   new_run:=p_run;
   if player.paid=new_run then return jsonb_build_object('ok',false,'code','closed');end if;
   if player.active=new_run then return jsonb_build_object('ok',true,'stage',player.stage,'run',player.active,'diamonds',player.diamonds,'energyMode',true,'cost',15,'remaining',dm_private.energy_v2_remaining(p_actor,15));end if;
   if exists(select 1 from public.dm_energy_v2_spends where student_id=p_actor and request_id=md5('kingdom:'||new_run)::uuid) then return jsonb_build_object('ok',false,'code','closed');end if;
   charge:=public.dm_energy_v2_spend(p_actor,md5('kingdom:'||new_run)::uuid,'formerly_limited_game');
   if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('code','energy','message','Oynamak için 15 enerji gerekli.','energyMode',true,'cost',15);end if;
   update dm_private.kingdom_progress set active=new_run,started_at=ts where student_id=p_actor returning * into player;
   return charge||jsonb_build_object('ok',true,'stage',player.stage,'run',player.active,'diamonds',player.diamonds,'energyMode',true,'cost',15,'remaining',dm_private.energy_v2_remaining(p_actor,15));
  end if;
  update dm_private.kingdom_progress set active=gen_random_uuid(),started_at=ts where student_id=p_actor returning * into player;
  return jsonb_build_object('ok',true,'stage',player.stage,'run',player.active,'diamonds',player.diamonds);
 end if;
 if p_op is distinct from 'finish' or p_run is null then return jsonb_build_object('ok',false,'code','request');end if;
 if player.paid=p_run then
 select value into v from public.extra_data where student_id=p_actor and key_name='yo';
 return jsonb_build_object('ok',true,'stage',player.stage,'yo',v);end if;
 if player.active is distinct from p_run or p_stage is distinct from player.stage or coalesce((p_proof->>'diamonds')::int,0)<1 or coalesce((p_proof->>'ticks')::int,0) not between 1000 and 225000 or extract(epoch from ts-player.started_at)+1<(p_proof->>'ticks')::int*.008 then return jsonb_build_object('ok',false,'code','verification');end if;
 
        select gold into current_gold from public.students where id=p_actor and status='approved' and frozen_at is null for update;
        if not found then raise exception 'Account unavailable'; end if;
        select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
        if v is null or jsonb_typeof(v)<>'object' then raise exception 'Student progress required'; end if;
        insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'arcade:kingdom:'||p_run::text,'kingdom',0,'{}'::integer[],bonus_xp,bonus_gold);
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
        
 update dm_private.kingdom_progress set active=null,paid=p_run,stage=stage%50+1,completed=completed+1,diamonds=diamonds+(p_proof->>'diamonds')::int where student_id=p_actor returning * into player;
 return jsonb_build_object('ok',true,'stage',player.stage,'yo',v);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_goal3d_play(p_actor uuid, p_op text, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare charge jsonb; available int; ticks int; charged_energy int; st public.students; s public.dm_goal3d_progress; d date:=(now() at time zone 'Europe/Istanbul')::date; access jsonb; outcome jsonb:='{}'; good boolean; q jsonb; v jsonb; ver bigint; credited integer; day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
begin
 select * into st from public.students where id=p_actor and status='approved' and role='student' and frozen_at is null for update;
 if not found or coalesce(st.profile->>'teacher_portal_guest','false')='true' then raise exception 'Öğrenci oturumu gerekli.'; end if;
 insert into public.dm_goal3d_progress(student_id) values(p_actor) on conflict do nothing;
 select * into s from public.dm_goal3d_progress where student_id=p_actor for update;
 if s.reward_day<>d then s.reward_day:=d;s.used:=0;end if;
 access:=public.dm_goal3d_access(p_actor);
 if p_op='start' then
  if s.run_id is null then
   if not (access->>'premium')::boolean and (access->>'remaining')::int<=0 then return access||jsonb_build_object('ok',false,'message','Bugünkü oyun hakkın doldu.');end if;
   s.run_id:=gen_random_uuid();
   if dm_private.energy_v2_enabled(p_actor) then
    charge:=public.dm_energy_v2_spend(p_actor,md5('goal3d:'||s.run_id)::uuid,'free_game');
    if not coalesce((charge->>'ok')::boolean,false) then return access||charge||jsonb_build_object('message','Oyuna başlamak için 5 enerji gerekli.');end if;
    charged_energy:=(charge->>'energy')::int;
   elsif access->>'plan'='free' then
    available:=coalesce(public.dm_pwm_energy(st),0);
    if available<5 then return access||jsonb_build_object('ok',false,'message','Oyuna başlamak için 5 enerji gerekli.','energy',available);end if;
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=p_actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,-5,available-5,'word-goal-3d:'||s.run_id);
    charged_energy:=available-5;
   end if;
   s.used:=s.used+1;s.goals:=0;s.run_xp:=0;s.question:=public.dm_goal3d_question(s.total_goals,s.seen);s.seen:=array_append(s.seen,lower(s.question->>'en'));s.last_question:=null;s.last_reply:=null;
  end if;
 elsif p_op='answer' then
  if p_question is not null and p_question=s.last_question then return s.last_reply;end if;
  if s.run_id is null or p_question is null or p_pick is null or p_pick not in (0,1) or p_question::text<>s.question->>'id' then return access||jsonb_build_object('ok',false,'message','Tur güncellendi. Tekrar aç.');end if;
  q:=s.question; good:=p_pick=(q->>'correct')::integer;
  outcome:=jsonb_build_object('correct',good,'answer',q->>'tr','word',q->>'en');
  s.last_question:=p_question;
  if good then
    -- The locked run and question checks make each answer idempotent.
    -- One reward ledger entry per run/day avoids altering other games' daily run counts.
    insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
    values(p_actor,'goal3d:'||s.run_id::text||':'||day,'word-goal-3d',coalesce((q->>'grade')::int,0),'{}',5,0)
    on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+5;
    credited:=5;
    if credited=5 then
      insert into public.extra_data(student_id,key_name,value) values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(st.gold,0))) on conflict(student_id,key_name) do nothing;
      select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
      ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1);
      v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+5,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
      v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
      v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+5));
      v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
      v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+5));
      update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
      s.run_xp:=s.run_xp+5;
    end if;
    s.goals:=s.goals+1;s.total_goals:=s.total_goals+1;s.best:=greatest(s.best,s.goals);
    s.question:=public.dm_goal3d_question(s.total_goals,s.seen);s.seen:=array_append(s.seen,lower(s.question->>'en'));
  else s.run_id:=null;s.question:=null;end if;
 elsif p_op<>'status' then raise exception 'Geçersiz işlem.';end if;
 if cardinality(s.seen)>120 then s.seen:=s.seen[(cardinality(s.seen)-119):cardinality(s.seen)];end if;
 update public.dm_goal3d_progress set reward_day=s.reward_day,used=s.used,total_goals=s.total_goals,best=s.best,goals=s.goals,run_xp=s.run_xp,run_id=s.run_id,question=s.question,seen=s.seen,last_question=s.last_question,last_reply=s.last_reply,updated_at=now() where student_id=p_actor;
 outcome:=public.dm_goal3d_access(p_actor)||outcome||jsonb_build_object('runId',s.run_id,'question',s.question-'tr'-'correct','goals',s.goals,'totalGoals',s.total_goals,'best',s.best,'runXp',s.run_xp);
 if p_op='answer' then
  select value into v from public.extra_data where student_id=p_actor and key_name='yo';
  outcome:=outcome||jsonb_build_object('yo',v);
  update public.dm_goal3d_progress set last_reply=outcome where student_id=p_actor;end if;
 if charged_energy is not null then outcome:=outcome||jsonb_build_object('energy',charged_energy);end if;
 if charge is not null then outcome:=outcome||jsonb_build_object('paidEnergy',(charge->>'paidEnergy')::bigint);end if;
 return outcome;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_goal3d_access(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare p text:=dm_private.game_preview_plan(actor); d date:=(now() at time zone 'Europe/Istanbul')::date;
 used int; old_used int; bonus int;
begin
 if dm_private.energy_v2_enabled(actor) then return jsonb_build_object('ok',true,'plan',p,'premium',p='premium_pro','energyMode',true,'cost',5,'limit',dm_private.energy_v2_remaining(actor,5),'remaining',dm_private.energy_v2_remaining(actor,5),'period','energy'); end if;
 select coalesce((select x.used from public.dm_goal3d_progress x where x.student_id=actor and x.reward_day=d),0) into used;
 select count(*) into old_used from public.dm_goal_runs where student_id=actor and started_at>=d::timestamp at time zone 'Europe/Istanbul';
 select count(*) into bonus from dm_ad_rewards.premium_offers where student_id=actor and game='word-goal' and reward_day=d and redeemed_at is not null;
 return jsonb_build_object('ok',true,'plan',p,'premium',p='premium_pro','limit',case when p='premium_pro' then 999 else (case when p='pro' then 5 else 2 end)+bonus end,'remaining',case when p='premium_pro' then 999 else greatest(0,(case when p='pro' then 5 else 2 end)+bonus-used-old_used) end,'period','day');
end $function$;

CREATE OR REPLACE FUNCTION public.dm_goal_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; u public.dm_goal_progress; r public.dm_goal_runs;
  charge jsonb; prem boolean; available int; ticks int; questions jsonb; more boolean; batch_size int;
begin
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select * into r from public.dm_goal_runs where student_id=actor and run_id=run_key;
  if not found then
    insert into public.dm_goal_progress(student_id) values(actor) on conflict do nothing;
    select * into u from public.dm_goal_progress where student_id=actor;
    select * into r from public.dm_goal_runs where student_id=actor and result is null order by started_at desc limit 1;
    if found then return public.dm_goal_status(actor)||jsonb_build_object('runId',r.run_id,'playedLevel',r.level_no,'result',r.result,'rounds',r.rounds); end if;
    if u.completed and u.level_no>=168 then raise exception 'Geçersiz bölüm. Tüm oyun rotası tamamlandı.'; end if;
    batch_size:=12;
    prem:=public.dm_pwm_is_premium(actor);
    if not prem and (public.dm_game_access(actor,'word-goal')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.'; end if;
    if dm_private.energy_v2_enabled(actor) then
      charge:=public.dm_energy_v2_spend(actor,md5('goal:'||run_key)::uuid,'free_game');
      if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
    else
      available:=public.dm_pwm_energy(st);
      if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
    end if;

    with bank as materialized (
      select distinct on (class_no, lower(trim(english)))
        class_no, unit_no, trim(english) as en, trim(turkish) as tr
      from public.dm_premium_course_words(u.level_no)
      where true and trim(english)<>'' and trim(turkish)<>''
      order by class_no, lower(trim(english)), unit_no, trim(turkish), trim(english)
    ), page as (
      select * from bank order by class_no, unit_no, lower(en) limit (batch_size+1)
    ), targets as (
      select * from page order by class_no,unit_no,lower(en) limit batch_size
    ), choices as (
      select t.*, array(
        select opt from (
          select t.tr as opt union all
          select d.tr from (
            select tr from (select min(tr) as tr, bool_or(class_no=t.class_no) as same_class
              from bank where lower(tr)<>lower(t.tr) group by lower(tr)) pool
            order by same_class desc, random() limit 3
          ) d
        ) options order by random()
      ) as opts from targets t
    )
    select jsonb_agg(jsonb_build_object('en',en,'options',opts,'answer',array_position(opts,tr)-1)
      order by class_no,unit_no,lower(en)), (select count(*)>batch_size from page) into questions,more
      from choices where cardinality(opts)=4;
    more:=u.level_no<168;
    if questions is null or jsonb_array_length(questions)<4 then raise exception 'Geçersiz bölüm. Yeni kelime bulunamadı.'; end if;

    if not dm_private.energy_v2_enabled(actor) then
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,
      energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
      where id=actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
      values(actor,-5,available-5,'premium-goal:'||run_key);
    end if;
    if not prem then update public.dm_goal_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
    insert into public.dm_goal_runs(student_id,run_id,level_no,rounds,has_more)
      values(actor,run_key,u.level_no,questions,more) returning * into r;
  end if;
  return public.dm_goal_status(actor)||jsonb_build_object('runId',run_key,'playedLevel',r.level_no,'result',r.result,
    'rounds',r.rounds);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_surf_play(p_actor uuid, p_op text, p_run uuid DEFAULT NULL::uuid, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare charge jsonb; available int; ticks int; charged_energy int; st public.students; s public.dm_surf_progress; today date:=(now() at time zone 'Europe/Istanbul')::date;
 day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD'); plan text; premium boolean; ads integer; remaining integer; grade integer;
 q jsonb; good boolean; v jsonb; ver bigint; result jsonb:='{}'; last_xp int:=0;
begin
 if p_op not in ('status','start','answer','finish') then raise exception 'Geçersiz işlem.';end if;
 select * into st from public.students where id=p_actor and status='approved' and role='student' and frozen_at is null for update;
 if not found or coalesce(st.profile->>'teacher_portal_guest','false')='true' or st.username='dijimedu_demo' then raise exception 'Kişisel öğrenci oturumu gerekli.';end if;
 insert into public.dm_surf_progress(student_id) values(p_actor) on conflict do nothing;
 select * into s from public.dm_surf_progress where student_id=p_actor for update;
 if s.reward_day<>today then s.reward_day:=today;s.used:=0;end if;
 plan:=dm_private.game_preview_plan(p_actor); premium:=plan='premium_pro';
 select count(*)::int into ads from dm_ad_rewards.premium_offers where student_id=p_actor and game='dalga-sorfu' and reward_day=today and redeemed_at is not null;
 remaining:=case when dm_private.energy_v2_enabled(p_actor) then dm_private.energy_v2_remaining(p_actor,5) when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 grade:=case when coalesce(st.selected_class,st.class_no) between 1 and 10 then coalesce(st.selected_class,st.class_no) else 5 end;
 if p_op='start' then
  if p_run is null then raise exception 'Geçersiz oyun oturumu.';end if;
  if s.run_id is distinct from p_run then
   if remaining<=0 then return jsonb_build_object('ok',false,'message','Bugünkü oyun hakkın doldu.','premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
   if s.run_started_at is not null and s.run_started_at>clock_timestamp()-interval '1 second' then return jsonb_build_object('ok',false,'message','Yeni oyuna başlamak için bir saniye bekle.');end if;
   if dm_private.energy_v2_enabled(p_actor) then
    charge:=public.dm_energy_v2_spend(p_actor,md5('surf:'||p_run)::uuid,'free_game');
    if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('message','Oyuna başlamak için 5 enerji gerekli.','energyMode',true,'remaining',0);end if;
    charged_energy:=(charge->>'energy')::int;
   elsif plan='free' then
    available:=coalesce(public.dm_pwm_energy(st),0);
    if available<5 then return jsonb_build_object('ok',false,'message','Oyuna başlamak için 5 enerji gerekli.','energy',available,'premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=p_actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,-5,available-5,'dalga-sorfu:'||p_run);
    charged_energy:=available-5;
   end if;
   s.question_queue:='[]'::jsonb;s.used:=s.used+1;s.run_id:=p_run;s.run_started_at:=clock_timestamp();s.run_xp:=0;s.words:=0;
   s.question:=public.dm_surf_question(grade,0,s.seen);s.issued_at:=clock_timestamp();s.seen:=array_append(s.seen,lower(s.question->>'en'));s.last_question:=null;s.last_reply:=null;
  end if;
 elsif p_op='answer' then
  if p_run is null or p_question is null or p_run is distinct from s.run_id then return jsonb_build_object('ok',false,'message','Oyun oturumu değişti.');end if;
  if p_question=s.last_question and s.last_reply is not null then return s.last_reply||jsonb_build_object('duplicate',true);end if;
  if s.question is null or p_question::text<>s.question->>'id' or p_pick is null or p_pick<0 or p_pick>=jsonb_array_length(s.question->'options') then return jsonb_build_object('ok',false,'message','Soru güncellendi.');end if;
  if s.run_started_at < clock_timestamp()-interval '2 hours' then return jsonb_build_object('ok',false,'message','Oturum süresi doldu.');end if;
  if s.run_started_at>clock_timestamp()-make_interval(secs => s.words+1) then return jsonb_build_object('ok',false,'message','Cevap henüz kaydedilemiyor.');end if;
  q:=s.question; good:=(q->'options'->>p_pick)=q->>'tr';s.last_question:=p_question;
  result:=jsonb_build_object('correct',good,'answer',q->>'tr','word',q->>'en');
  if good then
   insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
   values(p_actor,'surf:'||s.run_id::text||':'||day,'dalga-sorfu',grade,'{}',5,0)
   on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+5;
   insert into public.extra_data(student_id,key_name,value) values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(st.gold,0))) on conflict(student_id,key_name) do nothing;
   select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
   ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1);
   v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+5,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
   v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
   v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+5));
   v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
   v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+5));
   update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
   s.run_xp:=s.run_xp+5;s.words:=s.words+1;last_xp:=5;
   s.question:=coalesce(s.question_queue->0,public.dm_surf_question(grade,s.words,s.seen));s.question_queue:=s.question_queue-0;s.issued_at:=clock_timestamp();s.seen:=array_append(s.seen,lower(s.question->>'en'));
  else s.question:=null;s.question_queue:='[]'::jsonb;end if;
 elsif p_op='finish' then
  if p_run is not distinct from s.run_id then s.question:=null;s.question_queue:='[]'::jsonb;end if;
 end if;
 if s.question is not null then
  while jsonb_array_length(s.question_queue)<5 loop
   q:=public.dm_surf_question(grade,s.words+jsonb_array_length(s.question_queue)+1,s.seen);
   s.question_queue:=s.question_queue||jsonb_build_array(q);
   s.seen:=array_append(s.seen,lower(q->>'en'));
  end loop;
 end if;
 if cardinality(s.seen)>120 then s.seen:=s.seen[cardinality(s.seen)-119:cardinality(s.seen)];end if;
 remaining:=case when dm_private.energy_v2_enabled(p_actor) then dm_private.energy_v2_remaining(p_actor,5) when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 result:=result||jsonb_build_object('ok',true,'premium',premium,'plan',plan,'remaining',remaining,'used',s.used,'adGrants',ads,'runId',s.run_id,'question',public.dm_surf_client_question(s.question),'questions',(select coalesce(jsonb_agg(public.dm_surf_client_question(value)),'[]'::jsonb) from jsonb_array_elements(s.question_queue)),'words',s.words,'runXp',s.run_xp,'xp',last_xp);
 if p_op='answer' then
   if v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo';end if;
   result:=result||jsonb_build_object('yo',v);s.last_reply:=result;
 end if;
 update public.dm_surf_progress set reward_day=s.reward_day,used=s.used,run_id=s.run_id,run_started_at=s.run_started_at,run_xp=s.run_xp,words=s.words,question=s.question,question_queue=s.question_queue,issued_at=s.issued_at,seen=s.seen,last_question=s.last_question,last_reply=s.last_reply,updated_at=now() where student_id=p_actor;
 if charged_energy is not null then result:=result||jsonb_build_object('energy',charged_energy);end if;
 if dm_private.energy_v2_enabled(p_actor) then result:=result||jsonb_build_object('energyMode',true,'cost',5,'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=p_actor),0));end if;
 return result;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_sapan_access(p_actor uuid, p_run uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 charge jsonb; available int; ticks int; charged_energy int;
 today date := (now() at time zone 'Europe/Istanbul')::date;
 student public.students;
 plan text;
 base_limit integer;
 credits integer;
 used integer;
 accepted boolean := true;
begin
 select * into student from public.students where id=p_actor
   and role='student' and status='approved' and frozen_at is null for update;
 if not found or coalesce(student.profile->>'teacher_portal_guest','false')='true' then
   return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
 end if;
 if now() < timestamptz '2026-11-30 17:00:00+03' and
   lower(replace(student.username,'ı','i')) !~ '^irmak($| )' then
   return jsonb_build_object('ok',false,'message','Papi Sapan Fırtınası henüz açılmadı.');
 end if;
 plan := dm_private.game_preview_plan(p_actor);
 base_limit := case when plan='pro' then 5 else 2 end;
 select count(*) into credits from dm_ad_rewards.premium_offers where student_id=p_actor
   and game='sapan-firtinasi' and reward_day=today and redeemed_at is not null;
 select count(*) into used from dm_private.sapan_plays where student_id=p_actor and play_day=today;
 if dm_private.energy_v2_enabled(p_actor) then
   if p_run is not null and not exists(select 1 from dm_private.sapan_plays where student_id=p_actor and play_day=today and run_id=p_run) then
     charge:=public.dm_energy_v2_spend(p_actor,md5('sapan:'||p_run)::uuid,'free_game');
     if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('message','Oyuna başlamak için 5 enerji gerekli.','remaining',0,'energyMode',true);end if;
     insert into dm_private.sapan_plays values (p_actor,today,p_run);
   end if;
   return jsonb_build_object('ok',true,'plan',plan,'used',used,'remaining',dm_private.energy_v2_remaining(p_actor,5),'energyMode',true,'cost',5,'energy',coalesce((charge->>'energy')::int,student.energy),'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=p_actor),0));
 end if;
 if p_run is not null and plan<>'premium_pro' and not exists(
   select 1 from dm_private.sapan_plays where student_id=p_actor and play_day=today and run_id=p_run
 ) then
   accepted := used < base_limit + credits;
   if accepted then
     if plan='free' then
      available:=coalesce(public.dm_pwm_energy(student),0);
      if available<5 then return jsonb_build_object('ok',false,'message','Oyuna başlamak için 5 enerji gerekli.','energy',available,'plan',plan,'used',used,'adGrants',credits,'remaining',greatest(0,base_limit+credits-used));end if;
      ticks:=greatest(0,floor(extract(epoch from now()-coalesce(student.energy_updated_at,now()))/900))::int;
      update public.students set energy=available-5,energy_updated_at=case when available>=student.energy_max then now() else coalesce(student.energy_updated_at,now())+ticks*interval '15 minutes' end where id=p_actor;
      insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,-5,available-5,'sapan-firtinasi:'||p_run);
      charged_energy:=available-5;
     end if;
     insert into dm_private.sapan_plays values (p_actor,today,p_run);
     used := used + 1;
   end if;
 end if;
 return jsonb_build_object('ok',accepted,'plan',plan,'used',used,'adGrants',credits,
   'remaining',case when plan='premium_pro' then 999 else greatest(0,base_limit+credits-used) end,
   'message',case when not accepted then 'Bugünkü oyun hakkın doldu.' end) || case when charged_energy is not null then jsonb_build_object('energy',charged_energy) else '{}'::jsonb end;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_break_start(actor uuid, run_key uuid, game_code text, chapter_no integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare charge jsonb; st public.students;r public.dm_break_runs;available int;ticks int;chosen int;unlocked int;d text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
begin
 if run_key is null or game_code is null or game_code not in ('kosu','zipla','patlat') then raise exception 'Geçersiz oyun.';end if;
 select * into st from public.students where id=actor and status='approved' and role='student' for update;
 if not found then raise exception 'Öğrenci oturumu gerekli.';end if;
 select * into r from public.dm_break_runs where id=run_key;
 if found then
  if r.student_id<>actor or r.game<>game_code then raise exception 'Oyun bulunamadı.';end if;
  return public.dm_break_status(actor)||public.dm_break_run_view(r);
 end if;
 select coalesce((select p.unlocked_chapter from public.dm_break_progress p where p.student_id=actor and p.game=game_code),1) into unlocked;
 chosen:=coalesce(chapter_no,unlocked);
 if chosen<1 or chosen>unlocked or chosen>15 then raise exception 'Bu bölüm henüz açılmadı.';end if;
 if dm_private.energy_v2_enabled(actor) then
   charge:=public.dm_energy_v2_spend(actor,md5('break:'||run_key)::uuid,'free_game');
   if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
   insert into public.dm_break_runs(id,student_id,game,day,start_chapter,chapter,highest_chapter) values(run_key,actor,game_code,d,chosen,chosen,chosen) returning * into r;
   return public.dm_break_status(actor)||public.dm_break_run_view(r)||jsonb_build_object('paidEnergy',(charge->>'paidEnergy')::bigint);
 end if;
 if (select count(*) from public.dm_break_runs where student_id=actor and day=d and game=game_code and not ranking_only)>=public.dm_plan_limit(actor,'mola') then raise exception 'Bugünkü oyun hakkın bitti, yarın yine gel';end if;
 ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900));
 available:=case when st.energy>=st.energy_max then st.energy else least(st.energy_max,st.energy+ticks) end;
 if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
 insert into public.dm_break_runs(id,student_id,game,day,start_chapter,chapter,highest_chapter) values(run_key,actor,game_code,d,chosen,chosen,chosen) returning * into r;
 update public.students set energy=available-5,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=actor;
 insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,-5,available-5,'mola:'||run_key);
 return public.dm_break_status(actor)||public.dm_break_run_view(r);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_break_status(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students;d text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');games jsonb;available int;
begin
 select * into st from public.students where id=actor and status='approved' and role='student';
 if not found then raise exception 'Öğrenci oturumu gerekli.';end if;
 available:=case when st.energy>=st.energy_max then st.energy else least(st.energy_max,st.energy+greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int) end;
 select jsonb_object_agg(g,jsonb_build_object('unlocked',coalesce((select p.unlocked_chapter from public.dm_break_progress p where p.student_id=actor and p.game=g),1),'currentChapter',coalesce((select p.unlocked_chapter from public.dm_break_progress p where p.student_id=actor and p.game=g),1),'completedAll',coalesce((select p.completed_all from public.dm_break_progress p where p.student_id=actor and p.game=g),false),'chapters',(select jsonb_agg(jsonb_build_object('chapter',c.chapter,'title',c.title,'goal',c.goal,'theme',c.theme) order by c.chapter) from public.dm_break_chapters c where c.game=g),'remaining',case when dm_private.energy_v2_enabled(actor) then dm_private.energy_v2_remaining(actor,5) else greatest(0,public.dm_plan_limit(actor,'mola')-(select count(*) from public.dm_break_runs r where r.student_id=actor and r.day=d and r.game=g and not r.ranking_only)) end)) into games from unnest(array['kosu','zipla','patlat']) g;
 return jsonb_build_object('ok',true,'day',d,'games',games,'energy',available,'energyMax',st.energy_max)||case when dm_private.energy_v2_enabled(actor) then jsonb_build_object('energyMode',true,'cost',5,'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=actor),0)) else '{}'::jsonb end;
end $function$;

CREATE OR REPLACE FUNCTION dm_private.duel_kafa_remaining(actor uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select case when dm_private.energy_v2_enabled(actor) then case when public.dm_plan(actor,'student')='premium_pro' then 99 else 0 end else case public.dm_plan(actor,'student')
  when 'premium_pro' then 99
  else greatest(0,(case when public.dm_plan(actor,'student')='pro' then 3 else 1 end)-
   (select count(*)::int from public.dm_live_duels
    where mode='kafa' and matched_at>=dm_private.duel_day_start()
      and actor in (host_id,guest_id))) end end
$function$;
create or replace function public.dm_farm_energy_entry(p_actor uuid) returns jsonb language plpgsql set search_path='' as $$
declare charge jsonb;
begin
 if not dm_private.energy_v2_enabled(p_actor) then return jsonb_build_object('ok',true,'energyMode',false);end if;
 if exists(select 1 from public.teacher_portal_guests where student_id=p_actor) then return jsonb_build_object('ok',false,'code','account');end if;
 charge:=public.dm_energy_v2_spend(p_actor,md5('farm-first-entry:'||p_actor)::uuid,'free_game');
 return charge||jsonb_build_object('energyMode',true,'cost',5);
end;$$;
revoke all on function public.dm_farm_energy_entry(uuid) from public,anon,authenticated;
grant execute on function public.dm_farm_energy_entry(uuid) to service_role;