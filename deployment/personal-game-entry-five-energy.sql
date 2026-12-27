-- Personal games: every NEW game entry costs five energy for every plan.
-- Resume/retry paths, daily play allowances, rewards, teacher games and learning routes remain separate.
CREATE OR REPLACE FUNCTION dm_private.charge_personal_game_entry(actor uuid, game_key text, entry_id uuid)
RETURNS jsonb LANGUAGE plpgsql SET search_path TO '' AS $fn$
DECLARE st public.students; available integer; ticks integer; why text;
BEGIN
 IF entry_id IS NULL OR game_key IS NULL OR game_key NOT IN ('dortnala','kartopu','kusatma','kristal','rush','okcu','maden','zirve','sapan-firtinasi','farm','kafa','vinc','hazine','balikci','asmaca') THEN
  RETURN jsonb_build_object('ok',false,'code','invalid','message','Geçersiz oyun girişi.');
 END IF;
 SELECT * INTO st FROM public.students WHERE id=actor AND status='approved' AND role='student'
   AND frozen_at IS NULL AND username<>'dijimedu_demo'
   AND NOT EXISTS(SELECT 1 FROM public.teacher_portal_guests g WHERE g.student_id=actor)
   AND coalesce(profile->>'teacher_portal_guest','false')='false' FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','account','message','Kişisel öğrenci hesabına giriş yap.'); END IF;
 why:=game_key||':'||entry_id;
 available:=coalesce(public.dm_pwm_energy(st),0);
 IF EXISTS(SELECT 1 FROM public.energy_transactions WHERE student_id=actor AND reason=why AND change_amount=-5) THEN
  RETURN jsonb_build_object('ok',true,'duplicate',true,'energy',available,'energyMax',st.energy_max);
 END IF;
 IF available<5 THEN RETURN jsonb_build_object('ok',false,'code','energy','message','Oyuna başlamak için 5 enerji gerekli.','mesaj','Oyuna başlamak için 5 enerji gerekli.','energy',available,'energyMax',st.energy_max); END IF;
 ticks:=greatest(0,floor(extract(epoch FROM now()-coalesce(st.energy_updated_at,now()))/900))::integer;
 UPDATE public.students SET energy=available-5,energy_updated_at=CASE WHEN available>=st.energy_max THEN now()
  ELSE coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' END WHERE id=actor;
 INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,-5,available-5,why);
 RETURN jsonb_build_object('ok',true,'energy',available-5,'energyMax',st.energy_max);
END $fn$;
REVOKE ALL ON FUNCTION dm_private.charge_personal_game_entry(uuid,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION dm_private.charge_personal_game_entry(uuid,text,uuid) TO service_role;

-- Open-only games use the authenticated launch API, after subscription/launch checks.
CREATE OR REPLACE FUNCTION public.dm_personal_game_entry(actor uuid, game_key text, entry_id uuid)
RETURNS jsonb LANGUAGE plpgsql SET search_path TO '' AS $fn$
BEGIN
 IF game_key IS NULL OR game_key NOT IN ('farm','kafa','vinc','hazine','balikci','asmaca') THEN RETURN jsonb_build_object('ok',false,'code','invalid'); END IF;
 IF game_key IN ('kafa','vinc','hazine') AND dm_private.game_preview_plan(actor) IS DISTINCT FROM 'premium_pro' THEN
  RETURN jsonb_build_object('ok',false,'code','membership','message','Bu oyun Premium Pro üyeliği gerektirir.');
 END IF;
 RETURN dm_private.charge_personal_game_entry(actor,game_key,entry_id);
END $fn$;
REVOKE ALL ON FUNCTION public.dm_personal_game_entry(uuid,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dm_personal_game_entry(uuid,text,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.dm_goal3d_play(p_actor uuid, p_op text, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare available int; ticks int; charged_energy int; st public.students; s public.dm_goal3d_progress; d date:=(now() at time zone 'Europe/Istanbul')::date; access jsonb; outcome jsonb:='{}'; good boolean; q jsonb; v jsonb; ver bigint; credited integer; day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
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
   begin -- all memberships pay the same entry cost
    available:=coalesce(public.dm_pwm_energy(st),0);
    if available<5 then return access||jsonb_build_object('ok',false,'message','Oyuna başlamak için 5 enerji gerekli.','energy',available);end if;
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=p_actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,-5,available-5,'word-goal-3d:'||s.run_id);
    charged_energy:=available-5;
   end;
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
 return outcome;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_surf_play(p_actor uuid, p_op text, p_run uuid DEFAULT NULL::uuid, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare available int; ticks int; charged_energy int; st public.students; s public.dm_surf_progress; today date:=(now() at time zone 'Europe/Istanbul')::date;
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
 remaining:=case when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 grade:=case when coalesce(st.selected_class,st.class_no) between 1 and 10 then coalesce(st.selected_class,st.class_no) else 5 end;
 if p_op='start' then
  if p_run is null then raise exception 'Geçersiz oyun oturumu.';end if;
  if s.run_id is distinct from p_run then
   if remaining<=0 then return jsonb_build_object('ok',false,'message','Bugünkü oyun hakkın doldu.','premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
   if s.run_started_at is not null and s.run_started_at>clock_timestamp()-interval '1 second' then return jsonb_build_object('ok',false,'message','Yeni oyuna başlamak için bir saniye bekle.');end if;
   begin -- all memberships pay the same entry cost
    available:=coalesce(public.dm_pwm_energy(st),0);
    if available<5 then return jsonb_build_object('ok',false,'message','Oyuna başlamak için 5 enerji gerekli.','energy',available,'premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=p_actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,-5,available-5,'dalga-sorfu:'||p_run);
    charged_energy:=available-5;
   end;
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
 remaining:=case when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 result:=result||jsonb_build_object('ok',true,'premium',premium,'plan',plan,'remaining',remaining,'used',s.used,'adGrants',ads,'runId',s.run_id,'question',public.dm_surf_client_question(s.question),'questions',(select coalesce(jsonb_agg(public.dm_surf_client_question(value)),'[]'::jsonb) from jsonb_array_elements(s.question_queue)),'words',s.words,'runXp',s.run_xp,'xp',last_xp);
 if p_op='answer' then
   if v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo';end if;
   result:=result||jsonb_build_object('yo',v);s.last_reply:=result;
 end if;
 update public.dm_surf_progress set reward_day=s.reward_day,used=s.used,run_id=s.run_id,run_started_at=s.run_started_at,run_xp=s.run_xp,words=s.words,question=s.question,question_queue=s.question_queue,issued_at=s.issued_at,seen=s.seen,last_question=s.last_question,last_reply=s.last_reply,updated_at=now() where student_id=p_actor;
 if charged_energy is not null then result:=result||jsonb_build_object('energy',charged_energy);end if;
 return result;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_sapan_access(p_actor uuid, p_run uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 entry jsonb; charged_energy int;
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
 if p_run is not null and not exists(
   select 1 from dm_private.sapan_plays where student_id=p_actor and play_day=today and run_id=p_run
 ) then
   accepted := plan='premium_pro' OR used < base_limit + credits;
   if accepted then
     entry:=dm_private.charge_personal_game_entry(p_actor,'sapan-firtinasi',p_run);
     if not coalesce((entry->>'ok')::boolean,false) then
       return entry||jsonb_build_object('plan',plan,'used',used,'adGrants',credits,'remaining',case when plan='premium_pro' then 999 else greatest(0,base_limit+credits-used) end);
     end if;
     charged_energy:=(entry->>'energy')::integer;
     if plan<>'premium_pro' then
       insert into dm_private.sapan_plays values (p_actor,today,p_run);
       used := used + 1;
     end if;
   end if;
 end if;
 return jsonb_build_object('ok',accepted,'plan',plan,'used',used,'adGrants',credits,
   'remaining',case when plan='premium_pro' then 999 else greatest(0,base_limit+credits-used) end,
   'message',case when not accepted then 'Bugünkü oyun hakkın doldu.' end) || case when charged_energy is not null then jsonb_build_object('energy',charged_energy) else '{}'::jsonb end;
end $function$;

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
  plan text; cap int; used int;
  player dm_private.kristal_profiles%rowtype;
  attempt dm_private.kristal_runs%rowtype;
  response jsonb; entry jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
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
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'kristal',local_day); end if; 
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk);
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
      entry:=dm_private.charge_personal_game_entry(p_actor,'kristal',p_run);
      if not coalesce((entry->>'ok')::boolean,false) then return response||entry; end if;
      response:=response||entry;
      if cap is not null then used:=used+1; end if;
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
    'remaining',case when cap is not null then greatest(0,cap-used) end,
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
  plan text; cap int; used int;
  player dm_private.rush_profiles%rowtype;
  attempt dm_private.rush_runs%rowtype;
  response jsonb; entry jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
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
      entry:=dm_private.charge_personal_game_entry(p_actor,'rush',p_run);
      if not coalesce((entry->>'ok')::boolean,false) then return response||entry; end if;
      response:=response||entry;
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
    'remaining',case when cap is not null then greatest(0,cap-used) end,
    'wallet',coalesce(player.wallet,0),'owned',coalesce(player.owned,array[0]),'skin',coalesce(player.skin,0),
    'records',coalesce(player.records,'{}'),'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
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
  plan text; cap int; used int;
  player dm_private.okcu_profiles%rowtype;
  attempt dm_private.okcu_runs%rowtype;
  response jsonb; entry jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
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
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'okcu',local_day); end if; 
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk);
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
      entry:=dm_private.charge_personal_game_entry(p_actor,'okcu',p_run);
      if not coalesce((entry->>'ok')::boolean,false) then return response||entry; end if;
      response:=response||entry;
      if cap is not null then used:=used+1; end if;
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
    'remaining',case when cap is not null then greatest(0,cap-used) end,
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
  plan text; cap int; used int;
  player dm_private.maden_profiles%rowtype;
  attempt dm_private.maden_runs%rowtype;
  response jsonb; entry jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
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
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'maden',local_day); end if; 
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
      entry:=dm_private.charge_personal_game_entry(p_actor,'maden',p_run);
      if not coalesce((entry->>'ok')::boolean,false) then return response||entry; end if;
      response:=response||entry;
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
$function$;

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
  plan text; cap int; used int;
  player dm_private.zirve_profiles%rowtype;
  attempt dm_private.zirve_runs%rowtype;
  response jsonb; entry jsonb; paid jsonb; previous jsonb; v jsonb; current_gold numeric;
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
  cap:=case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 3 else 1 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'zirve',local_day); end if; 
 response:=jsonb_build_object('ok',true,'plan',plan,'limit',cap,'serverNow',ts,'launchAt',opens,'day',dk);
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
      entry:=dm_private.charge_personal_game_entry(p_actor,'zirve',p_run);
      if not coalesce((entry->>'ok')::boolean,false) then return response||entry; end if;
      response:=response||entry;
      if cap is not null then used:=used+1; end if;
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
    'remaining',case when cap is not null then greatest(0,cap-used) end,
    'selected',coalesce(player.selected,1),'bests',coalesce(player.bests,'{}'),
    'earnedXp',coalesce(player.xp,0),'earnedGold',coalesce(player.gold,0));
end
$function$;

CREATE OR REPLACE FUNCTION public.dm_dortnala(p_actor uuid, p_action text, p_run uuid, p_step integer, p_choice integer, p_bank jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_run public.dm_dortnala_runs;
  v_plan text;
  v_limit integer;
  v_used integer;
  v_level integer;
  v_now timestamptz;
  v_today timestamptz;
  v_elapsed double precision;
  v_rival integer;
  v_deck jsonb;
  v_question jsonb;
  v_pick jsonb;
  v_response jsonb; entry jsonb;
  v_wallet jsonb;
begin
  if not exists (
    select 1 from public.students where id=p_actor and role='student' and status='approved'
      and frozen_at is null and lower(username)<>'dijimedu_demo'
  ) then return jsonb_build_object('ok',false,'status',403,'mesaj','Kişisel öğrenci hesabı gerekli.'); end if;

  perform pg_advisory_xact_lock(hashtextextended('dortnala:'||p_actor::text,0));
  v_now := clock_timestamp();
  v_today := date_trunc('day',v_now at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_plan := public.dm_plan(p_actor,'student');
  v_limit := case v_plan when 'premium_pro' then null when 'pro' then 5 else 2 end;
  if v_plan='free' then v_limit:=v_limit+dm_private.personal_ad_credits(p_actor,'dortnala',(v_now at time zone 'Europe/Istanbul')::date); end if;
  select count(*) into v_used from public.dm_dortnala_runs where student_id=p_actor and started_at>=v_today;
  select (level_no+1)%12 into v_level from public.dm_dortnala_runs
    where student_id=p_actor and result='win' order by started_at desc limit 1;
  v_level := coalesce(v_level,0);
  v_response := jsonb_build_object('ok',true,'plan',v_plan,'limit',v_limit,'used',v_used,'nextLevel',v_level);
  if p_action='status' then return v_response; end if;

  select * into v_run from public.dm_dortnala_runs where student_id=p_actor and run_id=p_run;
  if not found then
    if p_action<>'start' then return jsonb_build_object('ok',false,'status',404,'mesaj','Yarış bulunamadı.'); end if;
    if v_limit is not null and v_used>=v_limit then return v_response||jsonb_build_object('limited',true); end if;
    if coalesce(jsonb_array_length(p_bank->v_level),0)<>12 then raise exception 'Dörtnala word bank is incomplete'; end if;

    -- Assign all answer orders once. The API only exposes the current prompt and its choices.
    with words as (select value pair from jsonb_array_elements(p_bank->v_level)),
    choices as (
      select w.pair,
        (select jsonb_agg(answer order by random())
         from (
           select w.pair->>1 answer
           union all
           select * from (select o.pair->>1 from words o where o.pair<>w.pair order by random() limit 3) others
         ) options) options
      from words w
    )
    select jsonb_agg(jsonb_build_object('word',pair->>0,'answer',pair->>1,'choices',options) order by random())
    into v_deck from choices;

    entry:=dm_private.charge_personal_game_entry(p_actor,'dortnala',p_run);
    if not coalesce((entry->>'ok')::boolean,false) then return v_response||entry; end if;
    v_response:=v_response||entry;
    update public.dm_dortnala_runs set result='quit' where student_id=p_actor and result is null;
    insert into public.dm_dortnala_runs(student_id,run_id,level_no,started_at,deck,rivals)
    select p_actor,p_run,v_level,v_now,v_deck,
      jsonb_agg(jsonb_build_array(1.5+i*.64+random()*.5,1.55+i*.13+random()*.78) order by i)
    from generate_series(0,2) as racers(i)
    returning * into v_run;
    v_response := v_response||jsonb_build_object('used',v_used+1);
  end if;

  v_elapsed := greatest(0,extract(epoch from coalesce(v_run.paused_at,v_now)-v_run.started_at)-v_run.pause_seconds);
  if v_run.result is null then
    if v_run.started_at<v_now-interval '12 hours' or p_action='quit' then
      v_run.result := 'quit';
    elsif v_run.wrong_count>0 then
      select i::integer into v_rival from jsonb_array_elements(v_run.rivals) with ordinality r(pair,i)
        where (pair->>0)::double precision+11*(pair->>1)::double precision<=v_elapsed
        order by (pair->>0)::double precision+11*(pair->>1)::double precision limit 1;
      if v_rival is not null then
        v_run.result := 'rival';
        v_run.winner := v_rival;
      end if;
    end if;

    if v_run.result is null then
      if p_action='pause' and v_run.paused_at is null then
        v_run.paused_at := v_now;
      elsif p_action='resume' and v_run.paused_at is not null then
        v_run.pause_seconds := v_run.pause_seconds+extract(epoch from v_now-v_run.paused_at);
        v_run.paused_at := null;
      elsif p_action='answer' and p_step=v_run.step_no then
        if v_run.paused_at is not null then return jsonb_build_object('ok',false,'status',409,'mesaj','Önce yarışa devam et.'); end if;
        v_question := v_run.deck->v_run.step_no;
        v_pick := v_question->'choices'->p_choice;
        if v_pick is null then return jsonb_build_object('ok',false,'status',400,'mesaj','Geçerli bir şık seç.'); end if;
        v_run.last_answer := jsonb_build_object('step',p_step,'choice',p_choice,'answer',v_question->'answer','right',v_pick=v_question->'answer');
        v_run.step_no := v_run.step_no+1;
        if v_pick=v_question->'answer' then
          v_run.correct_count := v_run.correct_count+1;
          if v_run.correct_count=12 then
            v_run.result := 'win';
            v_response := v_response||jsonb_build_object('nextLevel',(v_run.level_no+1)%12);
            insert into public.extra_data(student_id,key_name,value)
              select id,'yo',jsonb_build_object('totalXp',coalesce(xp,0),'altin',coalesce(gold,0))
              from public.students where id=p_actor on conflict (student_id,key_name) do nothing;
            v_wallet := public.dm_arcade_xp_claim(p_actor,jsonb_build_array(
              jsonb_build_object('key','arcade:dortnala:'||p_run::text,'game','dortnala','xp',300)
            ));
          end if;
        else
          v_run.wrong_count := v_run.wrong_count+1;
          if v_run.wrong_count=2 then v_run.result := 'errors';
          else
            select jsonb_agg(choice order by random()) into v_pick from jsonb_array_elements(v_question->'choices') choice;
            v_run.deck := v_run.deck||jsonb_build_array(jsonb_set(v_question,'{choices}',v_pick));
          end if;
        end if;
      end if;
    end if;
    if v_run.result is not null then v_run.elapsed_at_finish := v_elapsed; end if;

    if p_action not in ('sync','start') or v_run.result is not null then
      update public.dm_dortnala_runs set paused_at=v_run.paused_at,pause_seconds=v_run.pause_seconds,
        deck=v_run.deck,step_no=v_run.step_no,correct_count=v_run.correct_count,wrong_count=v_run.wrong_count,
        last_answer=v_run.last_answer,result=v_run.result,winner=v_run.winner,elapsed_at_finish=v_run.elapsed_at_finish
      where student_id=p_actor and run_id=p_run;
    end if;
  end if;

  if v_run.result is null then v_question := (v_run.deck->v_run.step_no)-'answer';
  else v_question := null; end if;
  if v_run.result='win' and v_wallet is null then
    select jsonb_build_object('yo',value) into v_wallet from public.extra_data where student_id=p_actor and key_name='yo';
  end if;
  return v_response||jsonb_build_object(
    'run',v_run.run_id,'level',v_run.level_no,'step',v_run.step_no,'question',v_question,
    'correct',v_run.correct_count,'wrong',v_run.wrong_count,'rivals',v_run.rivals,'paused',v_run.paused_at is not null,
    'elapsed',coalesce(v_run.elapsed_at_finish,v_elapsed),'result',v_run.result,'winner',v_run.winner,
    'graded',case when p_action='answer' and (v_run.last_answer->>'step')::integer=p_step then v_run.last_answer end,
    'xp',case when v_run.result='win' then 300 else 0 end,'gold',case when v_run.result='win' then 50 else 0 end,
    'yo',v_wallet->'yo'
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.dm_kartopu_play(p_actor uuid, p_op text, p_run uuid DEFAULT NULL::uuid, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  player public.students;
  state dm_private.kartopu_progress;
  today date := (now() at time zone 'Europe/Istanbul')::date;
  day text := today::text;
  opens_at constant timestamptz := '2026-12-13 16:00:00+03';
  plan text;
  cap integer;
  access jsonb; entry jsonb;
  reply jsonb := '{}'::jsonb;
  graded jsonb;
  good boolean;
  balance jsonb;
  revision bigint;
begin
  select * into player from public.students where id=p_actor and role='student'
    and status='approved' and frozen_at is null for update;
  if not found or coalesce(player.profile->>'teacher_portal_guest','false')='true' then
    return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
  end if;
  plan := public.dm_plan(p_actor,'student');
  cap := case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 5 else 2 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'kartopu',today); end if;
  if now()<opens_at and plan is distinct from 'premium_pro' then
    return jsonb_build_object('ok',false,'code','early','launchAt',opens_at,'serverNow',now(),
      'message','Erken erişim Premium Pro ile açılır.');
  end if;
  select * into state from dm_private.kartopu_progress where student_id=p_actor for update;
  if not found then
    state.reward_day:=today; state.plays:=0; state.stage:=0; state.unit:=0; state.word_key:='';
  elsif state.reward_day<>today then
    state.reward_day:=today; state.plays:=0;
  end if;
  access := jsonb_build_object('ok',true,'plan',plan,'remaining',
    case when cap is not null then greatest(0,cap-state.plays) end,'launchAt',opens_at,'serverNow',now());
  if p_op='status' then return access; end if;
  if p_run is null then return jsonb_build_object('ok',false,'message','Geçersiz oturum.'); end if;

  if p_op='start' then
    if state.run_id=p_run then
      if state.started_at<=now()-interval '2 hours' or state.question is null then
        return jsonb_build_object('ok',false,'message','Bu tur sona erdi.');
      end if;
      return access||jsonb_build_object('question',state.question-array['tr','key','unit'],
        'correctCount',state.correct,'wrongCount',state.wrong,'runXp',state.correct*3);
    end if;
    if cap is not null and state.plays>=cap then
      return access||jsonb_build_object('ok',false,'code','limit','message','Bugünkü oyun hakkın doldu.');
    end if;
    if state.started_at>clock_timestamp()-interval '1 second' then
      return jsonb_build_object('ok',false,'message','Yeni tur için bir saniye bekle.');
    end if;
    state.question:=dm_private.kartopu_question(state.stage,state.unit,state.word_key);
    if state.question is null and state.stage>=14 then
      state.stage:=0;state.unit:=0;state.word_key:='';
      state.question:=dm_private.kartopu_question(0,0,'');
    end if;
    if state.question is null then return jsonb_build_object('ok',false,'message','Kelime havuzu yüklenemedi.'); end if;
    entry:=dm_private.charge_personal_game_entry(p_actor,'kartopu',p_run);
    if not coalesce((entry->>'ok')::boolean,false) then return access||entry; end if;
    access:=access||entry;
    if cap is not null then state.plays:=state.plays+1; end if;
    state.run_id:=p_run; state.started_at:=clock_timestamp(); state.issued_at:=state.started_at;
    state.correct:=0; state.wrong:=0; state.last_question:=null; state.last_reply:=null;
  elsif p_op='answer' then
    if state.run_id is distinct from p_run or state.started_at<=now()-interval '2 hours' then
      return jsonb_build_object('ok',false,'message','Oyun oturumunun süresi doldu. Yeni tur aç.');
    end if;
    if p_question=state.last_question and state.last_reply is not null then
      return state.last_reply||jsonb_build_object('duplicate',true);
    end if;
    if p_question is null or p_question::text is distinct from state.question->>'id'
        or p_pick is null or p_pick not between 0 and 1 then
      return jsonb_build_object('ok',false,'message','Bu soru artık açık değil.');
    end if;
    if state.issued_at>clock_timestamp()-interval '650 milliseconds' then
      return jsonb_build_object('ok',false,'code','wait','message','Atış hazırlanıyor.');
    end if;
    graded:=state.question;
    good:=(graded->'options'->>p_pick)=graded->>'tr';
    state.stage:=(graded->>'stage')::integer;
    state.unit:=(graded->>'unit')::integer;
    state.word_key:=graded->>'key';
    if good then
      state.correct:=state.correct+1;
      insert into public.extra_data(student_id,key_name,value)
        values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(player.gold,0)))
        on conflict(student_id,key_name) do nothing;
      select value into balance from public.extra_data where student_id=p_actor and key_name='yo' for update;
      revision:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((balance->>'guncelleme')::bigint,0)+1);
      balance:=balance||jsonb_build_object('totalXp',coalesce((balance->>'totalXp')::numeric,0)+3,
          'guncelleme',revision,'dmRewardVersion',revision,'dmProgressProtocol',1);
      balance:=jsonb_set(balance,'{xpGun}',case when balance#>>'{xpGun,tarih}'=day then balance->'xpGun'
          else jsonb_build_object('tarih',day,'xp',0) end);
      balance:=jsonb_set(balance,'{xpGun,xp}',to_jsonb(coalesce((balance#>>'{xpGun,xp}')::numeric,0)+3));
      balance:=jsonb_set(balance,'{log}',coalesce(balance->'log','{}'));
      balance:=jsonb_set(balance,array['log',day],to_jsonb(coalesce((balance#>>array['log',day])::numeric,0)+3));
      update public.extra_data set value=balance,updated_at=now() where student_id=p_actor and key_name='yo';
      insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'kartopu:'||p_run::text||':'||day,'papi-kartopu',least(state.stage,10),'{}',3,0)
        on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+excluded.xp;
      reply:=jsonb_build_object('yo',balance);
    else
      state.wrong:=state.wrong+1;
    end if;
    if state.wrong<2 then state.question:=dm_private.kartopu_question(state.stage,state.unit,state.word_key);
    else state.question:=null; end if;
    state.last_question:=p_question;
    state.issued_at:=clock_timestamp();
    reply:=reply||jsonb_build_object('correct',good,'answer',graded->>'tr','xp',case when good then 3 else 0 end,
      'done',state.question is null,'complete',state.question is null and state.wrong<2);
  else
    return jsonb_build_object('ok',false,'message','Geçersiz işlem.');
  end if;

  reply:=access||reply||jsonb_build_object('remaining',case when cap is not null then greatest(0,cap-state.plays) end,
    'question',state.question-array['tr','key','unit'],'correctCount',state.correct,'wrongCount',state.wrong,'runXp',state.correct*3);
  if p_op='answer' then state.last_reply:=reply; end if;

  insert into dm_private.kartopu_progress(student_id,reward_day,plays,stage,unit,word_key,run_id,started_at,
    issued_at,question,correct,wrong,last_question,last_reply)
  values(p_actor,state.reward_day,state.plays,state.stage,state.unit,state.word_key,state.run_id,state.started_at,
    state.issued_at,state.question,state.correct,state.wrong,state.last_question,state.last_reply)
  on conflict(student_id) do update
  set reward_day=excluded.reward_day,plays=excluded.plays,stage=excluded.stage,unit=excluded.unit,
    word_key=excluded.word_key,run_id=excluded.run_id,started_at=excluded.started_at,issued_at=excluded.issued_at,
    question=excluded.question,correct=excluded.correct,wrong=excluded.wrong,last_question=excluded.last_question,last_reply=excluded.last_reply;
  return reply;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_kusatma_play(p_actor uuid, p_op text, p_run uuid DEFAULT NULL::uuid, p_rev integer DEFAULT NULL::integer, p_state jsonb DEFAULT NULL::jsonb, p_result text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 r public.dm_kusatma; today date; plan text; quota int; used int; stage_no int;
 entry jsonb; reply jsonb; v jsonb; version bigint; local_now timestamp:=now() at time zone 'Europe/Istanbul';
 day_key text:=to_char(local_now,'YYYY-MM-DD');
 week_key text:=to_char(local_now,'IYYY')||'-H'||extract(week from local_now)::int;
 week_xp numeric;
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
 quota:=case plan when 'premium_pro' then null when 'pro' then 2 else 1 end;
 if plan='free' then quota:=quota+dm_private.personal_ad_credits(p_actor,'kusatma',today); end if;
 used:=case when r.day_key=today then r.plays else 0 end;
 stage_no:=coalesce(r.stage,1);
 if p_op='start' and (r.run is null or (r.result is not null and r.run<>p_run)) then
   if used>=quota then return jsonb_build_object('ok',false,'message','Günlük hakkın doldu. Yarın tekrar gel.'); end if;
   if p_rev is distinct from stage_no or p_run is null or p_state is null then raise exception 'Stage changed'; end if;
   entry:=dm_private.charge_personal_game_entry(p_actor,'kusatma',p_run);
   if not coalesce((entry->>'ok')::boolean,false) then return entry; end if;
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
 reply:=jsonb_build_object('ok',true,'stage',stage_no,'quota',quota,'used',used,'plan',plan)||coalesce(entry,'{}'::jsonb);
 if r.run is not null and (r.result is null or r.run=p_run) then
   if r.result='win' and v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo'; end if;
   return reply||jsonb_build_object('run',r.run,'state',r.state,'rev',r.revision,'result',r.result,'yo',v,
     'tick',least(1800,greatest(0,floor(extract(epoch from clock_timestamp()-r.started)*20))));
 end if;
 return reply;
end;
$function$;

CREATE OR REPLACE FUNCTION public.dm_arcade_verified_start(actor uuid, run_key text, game_code text, cls integer, unit_ids integer[], stop_id integer, tasks jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE s public.students; result jsonb; ticks integer; available integer; old_run public.dm_verified_runs; xp numeric; required_level integer;
BEGIN
 IF game_code IS NULL OR game_code NOT IN ('canavar','kule','fener') OR stop_id<>0 OR cls NOT between 1 and 10 OR cardinality(unit_ids)<>1 THEN RAISE EXCEPTION 'Geçersiz oyun kapsamı'; END IF;
 SELECT * INTO s FROM public.students WHERE id=actor AND status='approved' AND role='student' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Öğrenci oturumu gerekli'; END IF;
 SELECT coalesce((value->>'totalXp')::numeric,0) INTO xp FROM public.extra_data WHERE student_id=actor AND key_name='yo';
 required_level:=CASE game_code WHEN 'fener' THEN 11 WHEN 'canavar' THEN 20 ELSE 35 END;
 IF public.dm_student_level(coalesce(xp,0))<required_level AND NOT public.dm_level_early_access(actor) THEN RAISE EXCEPTION 'Bu oyun %. seviyede açılır.',required_level; END IF;
 SELECT * INTO old_run FROM public.dm_verified_runs WHERE student_id=actor AND run_id=run_key;
 IF FOUND THEN
  IF old_run.ranking_only OR old_run.expires_at<now() THEN RAISE EXCEPTION 'Oyun oturumu sona erdi. Yeniden aç.'; END IF;
  result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
  RETURN result||jsonb_build_object('enerjiKalan',s.energy,'enerjiMax',s.energy_max,'duplicate',true);
 END IF;
 -- Match the existing solo regeneration interval; lock and debit in the same transaction as session creation.
 ticks:=greatest(0,floor(extract(epoch FROM now()-coalesce(s.energy_updated_at,now()))/900));
 available:=case when s.energy>=s.energy_max then s.energy else least(s.energy_max,coalesce(s.energy,0)+ticks) end;
 IF available<5 THEN RAISE EXCEPTION 'Oynamak için 5 enerji gerekli.'; END IF;
 result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
 UPDATE public.students SET energy=available-5,energy_updated_at=CASE WHEN available>=s.energy_max THEN now() ELSE coalesce(s.energy_updated_at,now())+ticks*interval '15 minutes' END WHERE id=actor;
 IF available>coalesce(s.energy,0) THEN INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,available-coalesce(s.energy,0),available,'dolum'); END IF;
 INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,-5,available-5,game_code||':'||run_key);
 RETURN result||jsonb_build_object('enerjiKalan',available-5,'enerjiMax',s.energy_max,'eklenen',-5);
END $function$;
