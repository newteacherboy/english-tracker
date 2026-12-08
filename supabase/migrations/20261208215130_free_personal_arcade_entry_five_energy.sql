-- Charge five energy on a NEW personal free-plan run only; preserve the existing daily limits, retries and premium policy.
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
   if access->>'plan'='free' then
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
 return outcome;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_sapan_access(p_actor uuid, p_run uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 available int; ticks int; charged_energy int;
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
   if plan='free' then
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
