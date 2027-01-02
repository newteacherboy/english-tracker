-- Opt-in rollout only; legacy accounts retain existing rules.
CREATE OR REPLACE FUNCTION public.dm_goal3d_access(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare p text:=dm_private.game_preview_plan(actor); d date:=(now() at time zone 'Europe/Istanbul')::date;
 used int; old_used int; bonus int;
begin
 if dm_private.energy_v2_enabled(actor) then return jsonb_build_object('ok',true,'plan',p,'premium',p='premium_pro','energyMode',true,'cost',15,'limit',dm_private.energy_v2_remaining(actor,15),'remaining',dm_private.energy_v2_remaining(actor,15),'period','energy'); end if;
 select coalesce((select x.used from public.dm_goal3d_progress x where x.student_id=actor and x.reward_day=d),0) into used;
 select count(*) into old_used from public.dm_goal_runs where student_id=actor and started_at>=d::timestamp at time zone 'Europe/Istanbul';
 select count(*) into bonus from dm_ad_rewards.premium_offers where student_id=actor and game='word-goal' and reward_day=d and redeemed_at is not null;
 return jsonb_build_object('ok',true,'plan',p,'premium',p='premium_pro','limit',case when p='premium_pro' then 999 else (case when p='pro' then 5 else 2 end)+bonus end,'remaining',case when p='premium_pro' then 999 else greatest(0,(case when p='pro' then 5 else 2 end)+bonus-used-old_used) end,'period','day');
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
    charge:=public.dm_energy_v2_spend(p_actor,md5('goal3d:'||s.run_id)::uuid,'formerly_limited_game');
    if not coalesce((charge->>'ok')::boolean,false) then return access||charge||jsonb_build_object('message','Oyuna başlamak için 15 enerji gerekli.');end if;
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
 remaining:=case when dm_private.energy_v2_enabled(p_actor) then dm_private.energy_v2_remaining(p_actor,15) when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 grade:=case when coalesce(st.selected_class,st.class_no) between 1 and 10 then coalesce(st.selected_class,st.class_no) else 5 end;
 if p_op='start' then
  if p_run is null then raise exception 'Geçersiz oyun oturumu.';end if;
  if s.run_id is distinct from p_run then
   if remaining<=0 then return jsonb_build_object('ok',false,'message','Bugünkü oyun hakkın doldu.','premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
   if s.run_started_at is not null and s.run_started_at>clock_timestamp()-interval '1 second' then return jsonb_build_object('ok',false,'message','Yeni oyuna başlamak için bir saniye bekle.');end if;
   if dm_private.energy_v2_enabled(p_actor) then
    charge:=public.dm_energy_v2_spend(p_actor,md5('surf:'||p_run)::uuid,'formerly_limited_game');
    if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('message','Oyuna başlamak için 15 enerji gerekli.','energyMode',true,'remaining',0);end if;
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
 remaining:=case when dm_private.energy_v2_enabled(p_actor) then dm_private.energy_v2_remaining(p_actor,15) when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 result:=result||jsonb_build_object('ok',true,'premium',premium,'plan',plan,'remaining',remaining,'used',s.used,'adGrants',ads,'runId',s.run_id,'question',public.dm_surf_client_question(s.question),'questions',(select coalesce(jsonb_agg(public.dm_surf_client_question(value)),'[]'::jsonb) from jsonb_array_elements(s.question_queue)),'words',s.words,'runXp',s.run_xp,'xp',last_xp);
 if p_op='answer' then
   if v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo';end if;
   result:=result||jsonb_build_object('yo',v);s.last_reply:=result;
 end if;
 update public.dm_surf_progress set reward_day=s.reward_day,used=s.used,run_id=s.run_id,run_started_at=s.run_started_at,run_xp=s.run_xp,words=s.words,question=s.question,question_queue=s.question_queue,issued_at=s.issued_at,seen=s.seen,last_question=s.last_question,last_reply=s.last_reply,updated_at=now() where student_id=p_actor;
 if charged_energy is not null then result:=result||jsonb_build_object('energy',charged_energy);end if;
 if dm_private.energy_v2_enabled(p_actor) then result:=result||jsonb_build_object('energyMode',true,'cost',15,'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=p_actor),0));end if;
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
     charge:=public.dm_energy_v2_spend(p_actor,md5('sapan:'||p_run)::uuid,'formerly_limited_game');
     if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('message','Oyuna başlamak için 15 enerji gerekli.','remaining',0,'energyMode',true);end if;
     insert into dm_private.sapan_plays values (p_actor,today,p_run);
   end if;
   return jsonb_build_object('ok',true,'plan',plan,'used',used,'remaining',dm_private.energy_v2_remaining(p_actor,15),'energyMode',true,'cost',15,'energy',coalesce((charge->>'energy')::int,student.energy),'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=p_actor),0));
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
   charge:=public.dm_energy_v2_spend(actor,md5('break:'||run_key)::uuid,'formerly_limited_game');
   if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 15 enerji gerekli.';end if;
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
 select jsonb_object_agg(g,jsonb_build_object('unlocked',coalesce((select p.unlocked_chapter from public.dm_break_progress p where p.student_id=actor and p.game=g),1),'currentChapter',coalesce((select p.unlocked_chapter from public.dm_break_progress p where p.student_id=actor and p.game=g),1),'completedAll',coalesce((select p.completed_all from public.dm_break_progress p where p.student_id=actor and p.game=g),false),'chapters',(select jsonb_agg(jsonb_build_object('chapter',c.chapter,'title',c.title,'goal',c.goal,'theme',c.theme) order by c.chapter) from public.dm_break_chapters c where c.game=g),'remaining',case when dm_private.energy_v2_enabled(actor) then dm_private.energy_v2_remaining(actor,15) else greatest(0,public.dm_plan_limit(actor,'mola')-(select count(*) from public.dm_break_runs r where r.student_id=actor and r.day=d and r.game=g and not r.ranking_only)) end)) into games from unnest(array['kosu','zipla','patlat']) g;
 return jsonb_build_object('ok',true,'day',d,'games',games,'energy',available,'energyMax',st.energy_max)||case when dm_private.energy_v2_enabled(actor) then jsonb_build_object('energyMode',true,'cost',15,'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=actor),0)) else '{}'::jsonb end;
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
      charge:=public.dm_energy_v2_spend(actor,md5('goal:'||run_key)::uuid,'formerly_limited_game');
      if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 15 enerji gerekli.';end if;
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

CREATE OR REPLACE FUNCTION dm_private.race_remaining(actor uuid, race_mode text)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select case when dm_private.energy_v2_enabled(actor) then dm_private.energy_v2_remaining(actor,case when race_mode='papi' then 5 else 8 end) when dm_private.chest_play(actor) or public.dm_plan(actor,'student')='premium_pro' then 999 else greatest(0,1
   + (select count(*) from dm_ad_rewards.premium_offers
      where student_id=actor and game='race-'||race_mode and redeemed_at is not null
      and reward_day=(now() at time zone 'Europe/Istanbul')::date)
   - (select count(*) from public.dm_word_races
      where mode=race_mode and state in ('running','finished') and start_at>=dm_private.duel_day_start()
      and (host_id=actor or guest_id=actor)))::int end
$function$;

CREATE OR REPLACE FUNCTION dm_private.sapan_remaining(actor_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select case when dm_private.energy_v2_enabled(actor_id) then dm_private.energy_v2_remaining(actor_id,8) when dm_private.game_preview_plan(actor_id) = 'premium_pro' then 999 else greatest(0, 1
    + (select count(*) from dm_ad_rewards.premium_offers
        where student_id = actor_id and game = 'sapan-duel' and redeemed_at is not null
          and reward_day = (now() at time zone 'Europe/Istanbul')::date)
    - (select count(*) from dm_private.sapan_matches
        where started_at >= dm_private.duel_day_start() and actor_id in (host_id, guest_id)))::integer end
$function$;

CREATE OR REPLACE FUNCTION public.dm_word_race(p_token text, p_op text, p_race uuid DEFAULT NULL::uuid, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; h public.students; target public.students; d public.dm_word_races;
 now_at timestamptz:=clock_timestamp(); game_mode text:=p_data->>'mode'; remaining int;
 offer dm_ad_rewards.premium_offers; proof dm_ad_rewards.intents; deck jsonb; lanes jsonb;
 hs jsonb; gs jsonb; picked text; prize jsonb; is_host boolean;
 opp_done boolean; opp_left timestamptz; opp_seen timestamptz; my_done boolean;
 today date:=(now_at at time zone 'Europe/Istanbul')::date;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if p_op='invite' then
   return jsonb_build_object('ok',true,'offer',dm_private.race_invite_offer(s.id,p_race));
 end if;
 if p_op='rights' then return jsonb_build_object('ok',true,'live',dm_private.race_remaining(s.id,'live'),'papi',dm_private.race_remaining(s.id,'papi')); end if;
 if p_op in ('search','challenge','accept','papi','cancel','ad-prepare','ad-redeem','hold-watch','hold-release') then
   perform pg_advisory_xact_lock(hashtextextended('dijimedu:word-race:match',0));
   now_at:=clock_timestamp();
 end if;
 if p_op in ('hold-watch','hold-release') then
   select * into d from public.dm_word_races
   where id=p_race and state='seeking' and target_id=s.id
     and invite_hold_until>now_at and not invite_hold_ended for update;
   if d.id is null then return jsonb_build_object('ok',false,'message','Bu yarış davetinin süresi doldu.'); end if;
   if p_op='hold-release' then
     update public.dm_word_races set invite_hold_ended=true where id=d.id;
   elsif d.invite_ad_until is null then
     if not exists(select 1 from dm_ad_rewards.premium_offers
       where id::text=p_data->>'offerId' and student_id=s.id and game='race-live'
         and ad_id is null and expires_at>now_at) then
       return jsonb_build_object('ok',false,'message','Reklam teklifi bulunamadı.');
     end if;
     update public.dm_word_races set invite_ad_until=now_at+interval '45 seconds',
       invite_hold_until=now_at+interval '60 seconds' where id=d.id returning * into d;
   end if;
   return jsonb_build_object('ok',true,'holdUntil',d.invite_hold_until);
 end if;
 if p_op in ('ad-prepare','ad-redeem') then
   if game_mode is null or game_mode not in ('live','papi') then return jsonb_build_object('ok',false,'message','Geçersiz yarış türü.'); end if;
   perform 1 from public.students where id=s.id for update;
   if p_op='ad-prepare' then
     if dm_private.race_remaining(s.id,game_mode)>0 then return jsonb_build_object('ok',true,'claimed',true); end if;
     if exists (select 1 from dm_ad_rewards.intents where student_id=s.id and claimed_at is null and canceled_at is null and expires_at>now_at) then
       return jsonb_build_object('ok',false,'message','Açık reklam isteğinin tamamlanmasını bekle.');
     end if;
     update dm_ad_rewards.premium_offers set expires_at=now_at where student_id=s.id and ad_id is null and expires_at>now_at;
     insert into dm_ad_rewards.premium_offers(student_id,game) values(s.id,'race-'||game_mode) returning * into offer;
     return jsonb_build_object('ok',true,'offerId',offer.id);
   end if;
   select * into offer from dm_ad_rewards.premium_offers where id=p_race and student_id=s.id and game='race-'||game_mode for update;
   if offer.id is null then return jsonb_build_object('ok',false,'message','Reklam teklifi bulunamadı.'); end if;
   if offer.ad_id is null then
     select i.* into proof from dm_ad_rewards.intents i
      where i.student_id=s.id and i.kind='energy' and i.claimed_at is not null and i.transaction_id is not null
      and i.created_at>=offer.created_at and i.created_at<offer.expires_at and i.reward_day=today
      and not exists (select 1 from dm_ad_rewards.premium_offers used where used.ad_id=i.id)
      order by i.created_at limit 1 for update;
     if proof.id is null then return jsonb_build_object('ok',true,'claimed',false); end if;
     update dm_ad_rewards.premium_offers set ad_id=proof.id,reward_day=today,redeemed_at=now_at where id=offer.id;
   end if;
   return jsonb_build_object('ok',true,'claimed',true);
 end if;
 if p_op in ('search','challenge','accept','papi') then
   if p_op='papi' then game_mode:='papi'; else game_mode:='live'; end if;
   if game_mode='live' and not public.dm_social_allowed(s.id,'duels') then
     return jsonb_build_object('ok',false,'papiAvailable',true,'message','Canlı eşleşme bu hesapta kapalı.');
   end if;
   select * into d from public.dm_word_races
    where state='running' and start_at>now_at-interval '45 seconds' and (host_id=s.id or guest_id=s.id)
    order by start_at desc limit 1;
   if d.id is not null then return dm_private.race_view(d,s.id); end if;
   remaining:=dm_private.race_remaining(s.id,game_mode);
   if remaining<=0 then
     if p_op='accept' then
       select r.* into d from public.dm_word_races r where r.id=p_race and r.state='seeking'
         and r.target_id=s.id and r.host_id<>s.id and not r.invite_hold_ended
         and (r.invite_hold_until>now_at or (r.invite_hold_until is null and r.created_at>now_at-interval '30 seconds'))
         and not public.dm_blocked(r.host_id,s.id) and public.dm_social_allowed(r.host_id,'duels')
         and dm_private.race_remaining(r.host_id,'live')>0 for update;
       if d.id is not null then
         if d.invite_hold_until is null then
           update public.dm_word_races set invite_hold_until=now_at+interval '20 seconds'
             where id=d.id returning * into d;
         end if;
         return jsonb_build_object('ok',false,'paywall',true,'mode',game_mode,'hold',true,'id',d.id,
           'holdUntil',d.invite_hold_until);
       end if;
       if not exists (select 1 from public.dm_word_races r where r.id=p_race and r.state='seeking'
          and r.target_id is null and r.host_id<>s.id and r.created_at>now_at-interval '15 seconds'
          and not public.dm_blocked(r.host_id,s.id) and public.dm_social_allowed(r.host_id,'duels')) then
         return jsonb_build_object('ok',false,'message','Bu yarış daveti artık açık değil.');
       end if;
     end if;
     return jsonb_build_object('ok',false,'paywall',true,'mode',game_mode);
   end if;
   if p_op='papi' and p_race is not null then
     select * into d from public.dm_word_races where id=p_race and host_id=s.id for update;
     if d.id is null or d.state<>'seeking' or (d.invite_hold_until>now_at and not d.invite_hold_ended) or d.created_at>now_at-(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end) then
       return jsonb_build_object('ok',false,'message','Canlı arama henüz sona ermedi.');
     end if;
   end if;
   if p_op='challenge' then
     select * into target from public.students x
       where lower(trim(x.username))=lower(trim(coalesce(p_data->>'target',''))) limit 1;
     if target.id is null or target.id=s.id or public.dm_blocked(target.id,s.id)
       or not public.dm_social_allowed(target.id,'duels') then
       return jsonb_build_object('ok',false,'message','Bu arkadaşına yarış daveti gönderilemiyor.');
     end if;
   end if;
   if p_op in ('search','challenge') then
     select * into d from public.dm_word_races where state='seeking' and host_id=s.id
       and created_at>now_at-(case when target_id is null then interval '15 seconds' else interval '30 seconds' end) and target_id is not distinct from target.id
       order by created_at desc limit 1;
     if d.id is not null then return dm_private.race_view(d,s.id); end if;
   end if;
   if p_op='challenge' then
     update public.dm_word_races set state='cancelled' where host_id=s.id and state='seeking';
     insert into public.dm_word_races(host_id,mode,target_id) values(s.id,'live',target.id) returning * into d;
     return dm_private.race_view(d,s.id);
   end if;
   if game_mode='live' then
     select r.* into d from public.dm_word_races r
       where r.state='seeking' and not r.invite_hold_ended and r.host_id<>s.id
       and ((r.invite_hold_until is null and r.created_at>now_at-(case when r.target_id is null then interval '15 seconds' else interval '30 seconds' end))
         or (p_op='accept' and r.id=p_race and r.target_id=s.id and r.invite_hold_until>now_at))
       and (r.target_id is null or r.target_id=s.id)
       and (p_op='search' or r.id=p_race) and not public.dm_blocked(r.host_id,s.id)
       and public.dm_social_allowed(r.host_id,'duels') and dm_private.race_remaining(r.host_id,'live')>0
       order by (r.target_id is not null) desc,r.created_at limit 1 for update;
     if d.id is null then
       if p_op='accept' then return jsonb_build_object('ok',false,'message','Bu yarış daveti artık açık değil.'); end if;
       update public.dm_word_races set state='cancelled' where host_id=s.id and state='seeking';
       insert into public.dm_word_races(host_id,mode) values(s.id,'live') returning * into d;
       return dm_private.race_view(d,s.id);
     end if;
     select * into h from public.students where id=d.host_id;
     deck:=dm_private.race_course(h,s);
   else
     deck:=dm_private.race_course(s,null::public.students);
   end if;
   if coalesce(jsonb_array_length(deck),0)<18 then return jsonb_build_object('ok',false,'message','Yarışın kelimeleri hazırlanamadı.'); end if;
   update public.dm_word_races set state='cancelled' where host_id=s.id and state='seeking';
   if game_mode='live' then
     update public.dm_word_races set guest_id=s.id,state='running',start_at=clock_timestamp()+interval '5 seconds',course=deck
     where id=d.id returning * into d;
   else
     select jsonb_agg(case when random()<.68 then (e->>'lane')::int else ((e->>'lane')::int+1)%3 end order by n)
     into lanes from jsonb_array_elements(deck) with ordinality as items(e,n);
     insert into public.dm_word_races(host_id,mode,state,start_at,course,papi_lanes)
     values(s.id,'papi','running',clock_timestamp()+interval '4 seconds',deck,lanes) returning * into d;
   end if;
   return dm_private.race_view(d,s.id);
 end if;

 if p_op not in ('poll','cancel','finish','result','presence') then return jsonb_build_object('ok',false,'message','Geçersiz yarış işlemi.'); end if;
 select * into d from public.dm_word_races
 where id=p_race and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Yarış bulunamadı.'); end if;
 is_host:=d.host_id=s.id;

 if p_op='cancel' and d.state='seeking' and d.host_id=s.id then
   update public.dm_word_races set state='cancelled' where id=d.id returning * into d;
   return dm_private.race_view(d,s.id);
 end if;
 if d.state<>'running' then return dm_private.race_view(d,s.id); end if;

 -- Explicit leave during a live race forfeits immediately; temporary away forfeits after 5 seconds.
 if d.mode='live' and d.guest_id is not null then
   my_done := case when is_host then d.host_score is not null else d.guest_score is not null end;
   if p_op='cancel' and not my_done then
     d := dm_private.race_settle_forfeit(d, case when is_host then 'host' else 'guest' end);
     return dm_private.race_view(d,s.id)-'course';
   elsif p_op='presence' and coalesce((p_data->>'away')::boolean, false) then
     if not my_done then
       update public.dm_word_races
       set host_left_at = case when is_host then coalesce(host_left_at, now_at) else host_left_at end,
           guest_left_at = case when not is_host then coalesce(guest_left_at, now_at) else guest_left_at end
       where id=d.id returning * into d;
     end if;
     return dm_private.race_view(d,s.id)-'course';
   else
     update public.dm_word_races
     set host_seen_at = case when is_host then now_at else host_seen_at end,
         guest_seen_at = case when not is_host then now_at else guest_seen_at end,
         host_left_at = case when is_host then null else host_left_at end,
         guest_left_at = case when not is_host then null else guest_left_at end
     where id=d.id returning * into d;

     opp_done := case when is_host then d.guest_score is not null else d.host_score is not null end;
     opp_left := case when is_host then d.guest_left_at else d.host_left_at end;
     opp_seen := case when is_host then d.guest_seen_at else d.host_seen_at end;
     if not opp_done and (
       (opp_left is not null and opp_left <= now_at - interval '5 seconds')
       or (now_at >= d.start_at + interval '6 seconds' and coalesce(opp_seen, d.start_at) <= now_at - interval '5 seconds')
     ) then
       d := dm_private.race_settle_forfeit(d, case when is_host then 'guest' else 'host' end);
       return dm_private.race_view(d,s.id)-'course';
     end if;
   end if;
 end if;

 if p_op='presence' then return dm_private.race_view(d,s.id)-'course'; end if;
 if now_at<d.start_at+interval '45 seconds' then
   if p_op='finish' then return jsonb_build_object('ok',false,'early',true,'message','Yarış henüz bitmedi.'); end if;
   return dm_private.race_view(d,s.id);
 end if;
 if p_op='poll' or p_op='cancel' then return dm_private.race_view(d,s.id); end if;

 if p_op='finish' and now_at<d.start_at+interval '3 minutes' and
     (is_host and d.host_score is null or not is_host and d.guest_score is null) then
   lanes:=p_data->'lanes';
   if coalesce(jsonb_typeof(lanes),'null')<>'array' then return jsonb_build_object('ok',false,'message','Yarış sürüşü geçersiz.'); end if;
   if jsonb_array_length(lanes)<>jsonb_array_length(d.course)
     or exists(select 1 from jsonb_array_elements(lanes) x where jsonb_typeof(x)<>'number' or x::text not in ('-1','0','1','2'))
   then return jsonb_build_object('ok',false,'message','Yarış sürüşü geçersiz.'); end if;
   if is_host then d.host_score:=dm_private.race_score(d.course,lanes);
   else d.guest_score:=dm_private.race_score(d.course,lanes); end if;
   if d.mode='papi' then d.guest_score:=dm_private.race_score(d.course,d.papi_lanes); end if;
   update public.dm_word_races set host_score=d.host_score,guest_score=d.guest_score where id=d.id;
 end if;
 if (d.host_score is null or d.guest_score is null) and now_at<d.start_at+interval '62 seconds' then
   return dm_private.race_view(d,s.id)-'course';
 end if;
 hs:=coalesce(d.host_score,dm_private.race_score(d.course,null));
 gs:=coalesce(d.guest_score,dm_private.race_score(d.course,null));
 picked:=case
   when (hs->>'correct')::int>(gs->>'correct')::int then 'host'
   when (hs->>'correct')::int<(gs->>'correct')::int then 'guest'
   when (hs->>'distance')::int>(gs->>'distance')::int then 'host'
   when (hs->>'distance')::int<(gs->>'distance')::int then 'guest'
   else 'draw' end;
 if picked='host' and (hs->>'correct')::int>0 then prize:=dm_private.duel_award(d.host_id,d.id,'race-host',case when d.mode='papi' and exists(select 1 from public.dm_energy_v2_spends where student_id=d.host_id and request_id=md5('race:'||d.id)::uuid) then 200 else 300 end,case when d.mode='papi' and exists(select 1 from public.dm_energy_v2_spends where student_id=d.host_id and request_id=md5('race:'||d.id)::uuid) then 0 else 50 end);
 elsif picked='guest' and d.guest_id is not null and (gs->>'correct')::int>0 then prize:=dm_private.duel_award(d.guest_id,d.id,'race-guest',300,50); end if;
 update public.dm_word_races set state='finished',host_score=hs,guest_score=gs,winner=picked,
   award=case when prize is not null then case when d.mode='papi' and exists(select 1 from public.dm_energy_v2_spends where student_id=d.host_id and request_id=md5('race:'||d.id)::uuid) then '{"xp":200,"gold":0}'::jsonb else '{"xp":300,"gold":50}'::jsonb end end
 where id=d.id returning * into d;
 return dm_private.race_view(d,s.id);
end $function$;
create or replace function dm_private.energy_v2_charge_race() returns trigger language plpgsql security definer set search_path='' as $$
declare a uuid; charge jsonb; activity text;
begin
 if new.state<>'running' then return new;end if;
 if tg_op='UPDATE' and old.state='running' then return new;end if;
 activity:=case when new.mode='papi' then 'papi_duel' else 'live_duel' end;
 for a in select distinct v from unnest(array[new.host_id,case when activity='live_duel' then new.guest_id end]) v where v is not null order by v loop
  if dm_private.energy_v2_enabled(a) then
   charge:=public.dm_energy_v2_spend(a,md5('race:'||new.id)::uuid,activity);
   if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Yarış için enerji yetersiz';end if;
  end if;
 end loop;
 return new;
end;$$;
revoke all on function dm_private.energy_v2_charge_race() from public,anon,authenticated;
drop trigger if exists dm_energy_v2_charge_race on public.dm_word_races;
create trigger dm_energy_v2_charge_race before insert or update of state on public.dm_word_races for each row execute function dm_private.energy_v2_charge_race();
create or replace function dm_private.energy_v2_charge_sapan() returns trigger language plpgsql security definer set search_path='' as $$
declare a uuid; charge jsonb;
begin
 if new.state<>'playing' then return new;end if;
 if tg_op='UPDATE' and old.state='playing' then return new;end if;
 for a in select distinct v from unnest(array[new.host_id,new.guest_id]) v where v is not null order by v loop
  if dm_private.energy_v2_enabled(a) then
   charge:=public.dm_energy_v2_spend(a,md5('sapan-duel:'||new.id)::uuid,'live_duel');
   if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Düello için enerji yetersiz';end if;
  end if;
 end loop;
 return new;
end;$$;
revoke all on function dm_private.energy_v2_charge_sapan() from public,anon,authenticated;
drop trigger if exists dm_energy_v2_charge_sapan on dm_private.sapan_matches;
create trigger dm_energy_v2_charge_sapan before insert or update of state on dm_private.sapan_matches for each row execute function dm_private.energy_v2_charge_sapan();