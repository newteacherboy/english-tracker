-- Opt-in gameplay rollout. No accounts enabled by this migration.
create table if not exists dm_private.energy_v2_rollout (
 actor uuid primary key references public.students(id) on delete cascade
);
alter table dm_private.energy_v2_rollout enable row level security;
revoke all on dm_private.energy_v2_rollout from public,anon,authenticated;
grant select on dm_private.energy_v2_rollout to service_role;
create or replace function dm_private.energy_v2_enabled(p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from dm_private.energy_v2_rollout r where r.actor=p_actor)
$$;
revoke all on function dm_private.energy_v2_enabled(uuid) from public,anon,authenticated;
grant execute on function dm_private.energy_v2_enabled(uuid) to service_role;
create or replace function dm_private.energy_v2_remaining(p_actor uuid,p_cost integer) returns integer language sql stable security definer set search_path='' as $$
 select coalesce((select case when public.dm_plan(s.id,'student')='premium_pro' then 99 else least(99,floor((case when s.energy>=s.energy_max then s.energy else least(s.energy_max,coalesce(s.energy,0)+greatest(0,floor(extract(epoch from now()-coalesce(s.energy_updated_at,now()))/900))) end +coalesce(w.balance,0))/greatest(1,p_cost)))::int end from public.students s left join public.dm_paid_energy_wallets w on w.student_id=s.id where s.id=p_actor and s.status='approved' and s.role='student' and s.frozen_at is null),0)
$$;
revoke all on function dm_private.energy_v2_remaining(uuid,integer) from public,anon,authenticated;
grant execute on function dm_private.energy_v2_remaining(uuid,integer) to service_role;
create or replace function dm_private.energy_v2_charge_duel() returns trigger language plpgsql security definer set search_path='' as $$
declare a uuid; charge jsonb; activity text;
begin
 if new.status is distinct from 'matched' then return new; end if;
 if tg_op='UPDATE' and old.status='matched' then return new; end if;
 activity:=case when new.vs_papi or new.kind='papi' then 'papi_duel' else 'live_duel' end;
 for a in select distinct v from unnest(array[new.host_id,case when activity='live_duel' then new.guest_id end]) v where v is not null order by v loop
  if dm_private.energy_v2_enabled(a) then
   charge:=public.dm_energy_v2_spend(a,new.id,activity);
   if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Düello için enerji yetersiz'; end if;
  end if;
 end loop;
 return new;
end;$$;
revoke all on function dm_private.energy_v2_charge_duel() from public,anon,authenticated;
create trigger dm_energy_v2_charge_duel before insert or update of status on public.dm_live_duels for each row execute function dm_private.energy_v2_charge_duel();
CREATE OR REPLACE FUNCTION public.dm_arcade_verified_start(actor uuid, run_key text, game_code text, cls integer, unit_ids integer[], stop_id integer, tasks jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE s public.students; result jsonb; ticks integer; available integer; old_run public.dm_verified_runs; xp numeric; required_level integer; charge jsonb;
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
 IF dm_private.energy_v2_enabled(actor) THEN
  charge:=public.dm_energy_v2_spend(actor,md5('arcade:'||game_code||':'||run_key)::uuid,'free_game');
  IF NOT coalesce((charge->>'ok')::boolean,false) THEN RAISE EXCEPTION 'Oynamak için 5 enerji gerekli.'; END IF;
  result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
  RETURN result||jsonb_build_object('enerjiKalan',(charge->>'energy')::int,'enerjiMax',s.energy_max,'paidEnergy',(charge->>'paidEnergy')::bigint,'eklenen',-((charge->>'regularSpent')::int+(charge->>'paidSpent')::int));
 END IF;
 -- Match the existing solo regeneration interval; lock and debit in the same transaction as session creation.
 ticks:=greatest(0,floor(extract(epoch FROM now()-coalesce(s.energy_updated_at,now()))/900));
 available:=case when s.energy>=s.energy_max then s.energy else least(s.energy_max,coalesce(s.energy,0)+ticks) end;
 IF available<3 THEN RAISE EXCEPTION 'Oynamak için 3 enerji gerekli.'; END IF;
 result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
 UPDATE public.students SET energy=available-3,energy_updated_at=CASE WHEN available>=s.energy_max THEN now() ELSE coalesce(s.energy_updated_at,now())+ticks*interval '15 minutes' END WHERE id=actor;
 IF available>coalesce(s.energy,0) THEN INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,available-coalesce(s.energy,0),available,'dolum'); END IF;
 INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,-3,available-3,game_code||':'||run_key);
 RETURN result||jsonb_build_object('enerjiKalan',available-3,'enerjiMax',s.energy_max,'eklenen',-3);
END $function$;

CREATE OR REPLACE FUNCTION public.dm_parkur_question_step(actor uuid, run_key text, step_no integer, passed boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; oldrow public.dm_parkur_question_ledger; ticks int; balance int; cost int:=case when step_no<=2 then 0 else 1 end; consecutive int:=0; i int; rowdata record; gain int:=0; school_shared boolean:=false; combo_target int:=3; charge jsonb;
begin
 if actor is null or run_key !~ '^[a-zA-Z0-9_-]{16,100}$' or step_no not between 1 and 12 then raise exception 'Geçersiz parkur isteği';end if;
 select * into st from public.students where id=actor for update;
 if not found then raise exception 'Öğrenci bulunamadı';end if;
 if passed is null then
   select * into oldrow from public.dm_parkur_question_ledger where student_id=actor and run_id=run_key and question_no=step_no;
   if found then return jsonb_build_object('ok',true,'duplicate',true,'energy',st.energy,'max',st.energy_max);end if;
   if step_no>1 and not exists(select 1 from public.dm_parkur_question_ledger where student_id=actor and run_id=run_key and question_no=step_no-1 and answered) then raise exception 'Önceki soru tamamlanmadı';end if;
   if dm_private.energy_v2_enabled(actor) then
     charge:=public.dm_energy_v2_spend(actor,md5('parkur:'||run_key||':'||step_no)::uuid,'route_question');
     if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Enerji yetersiz'; end if;
     insert into public.dm_parkur_question_ledger(student_id,run_id,question_no) values(actor,run_key,step_no);
     return jsonb_build_object('ok',true,'energy',(charge->>'energy')::int,'paidEnergy',(charge->>'paidEnergy')::bigint,'max',st.energy_max,'charged',(charge->>'regularSpent')::int+(charge->>'paidSpent')::int);
   end if;
   ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900));
   balance:=case when st.energy>=st.energy_max then st.energy else least(st.energy_max,st.energy+ticks) end;
   if balance<cost then raise exception 'Enerji yetersiz';end if;
   insert into public.dm_parkur_question_ledger(student_id,run_id,question_no) values(actor,run_key,step_no);
   update public.students set energy=balance-cost, energy_updated_at=case when balance>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=actor;
   if cost>0 then insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,-cost,balance-cost,'parkur-question:'||run_key||':'||step_no);end if;
   return jsonb_build_object('ok',true,'energy',balance-cost,'max',st.energy_max,'charged',cost);
 end if;
 select * into oldrow from public.dm_parkur_question_ledger where student_id=actor and run_id=run_key and question_no=step_no for update;
 
 if not found then
   -- Some clients submit the answer without a successful preceding charge request.
   -- Charge and create the ledger atomically before recording the answer.
   if step_no>1 and not exists (
     select 1 from public.dm_parkur_question_ledger
     where student_id=actor and run_id=run_key and question_no=step_no-1 and answered
   ) then
     raise exception 'Önceki soru tamamlanmadı';
   end if;
   if dm_private.energy_v2_enabled(actor) then
     charge:=public.dm_energy_v2_spend(actor,md5('parkur:'||run_key||':'||step_no)::uuid,'route_question');
     if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Enerji yetersiz'; end if;
     insert into public.dm_parkur_question_ledger(student_id,run_id,question_no) values(actor,run_key,step_no) returning * into oldrow;
     st.energy:=(charge->>'energy')::int;
   else
   ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900));
   balance:=case when st.energy>=st.energy_max then st.energy else least(st.energy_max,st.energy+ticks) end;
   if balance<cost then raise exception 'Enerji yetersiz';end if;
   insert into public.dm_parkur_question_ledger(student_id,run_id,question_no)
     values(actor,run_key,step_no)
     returning * into oldrow;
   update public.students
     set energy=balance-cost,
         energy_updated_at=case when balance>=st.energy_max then now()
           else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
     where id=actor;
   if cost>0 then insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
     values(actor,-cost,balance-cost,'parkur-question:'||run_key||':'||step_no);end if;
   st.energy:=balance-cost;
   end if;
 end if;

 if oldrow.answered then return jsonb_build_object('ok',true,'duplicate',true,'energy',st.energy,'gain',0);end if;
 update public.dm_parkur_question_ledger set answered=true,correct=passed where student_id=actor and run_id=run_key and question_no=step_no;
 select exists(select 1 from public.dm_verified_runs where student_id=actor and run_id=run_key and deck->0->>'schoolVersion'='9') into school_shared;
 combo_target:=case when school_shared then 5 else 3 end;
 if passed and step_no>=3 then
   for i in reverse step_no..(case when school_shared then 3 else 1 end) loop
     if exists(select 1 from public.dm_parkur_question_ledger where student_id=actor and run_id=run_key and question_no=i and answered and correct) then
       consecutive:=consecutive+1;
     else exit;end if;
   end loop;
   if consecutive>=combo_target and consecutive%combo_target=0 then gain:=1;end if;
 end if;
 if gain>0 then
   balance:=greatest(st.energy,least(st.energy_max,st.energy+gain));gain:=balance-st.energy;
   if gain>0 then
    update public.students set energy=balance where id=actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,gain,balance,'parkur-combo:'||run_key||':'||step_no);
   end if;
 end if;
 return jsonb_build_object('ok',true,'energy',st.energy+gain,'max',st.energy_max,'gain',gain);
end $function$;

CREATE OR REPLACE FUNCTION dm_private.duel_rights(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare plan text; t0 timestamptz:=dm_private.duel_day_start(); today date:=(now() at time zone 'Europe/Istanbul')::date;
 live_used int; papi_used int; live_bonus int; papi_bonus int; unlimited boolean;
begin
 plan:=public.dm_plan(actor,'student');
 unlimited:=plan='premium_pro';
 if dm_private.energy_v2_enabled(actor) then
  return jsonb_build_object('plan',plan,'unlimited',unlimited,'energyMode',true,
    'live',jsonb_build_object('used',0,'limit',dm_private.energy_v2_remaining(actor,8),'remaining',dm_private.energy_v2_remaining(actor,8)),
    'papi',jsonb_build_object('used',0,'limit',dm_private.energy_v2_remaining(actor,5),'remaining',dm_private.energy_v2_remaining(actor,5)),
    'social',public.dm_social_allowed(actor,'duels'));
 end if;
 select count(*) into live_used from public.dm_live_duels d where d.kind='live' and d.mode<>'kafa' and (
   (d.host_id=actor and d.created_at>=t0 and (d.status in ('matched','finished')
     or (d.status='searching' and (d.created_at>now()-interval '30 seconds' or d.hold_until>now()))))
   or (d.guest_id=actor and d.matched_at>=t0));
 select count(*) into papi_used from public.dm_live_duels d where d.kind='papi' and d.host_id=actor and d.created_at>=t0 and d.status<>'cancelled';
 select count(*) filter(where game='duel-live'),count(*) filter(where game='duel-papi') into live_bonus,papi_bonus
  from dm_ad_rewards.premium_offers where student_id=actor and reward_day=today and redeemed_at is not null and game in ('duel-live','duel-papi');
 live_bonus:=live_bonus+coalesce((select h.live_extra from dm_private.chest14 h where h.actor=duel_rights.actor and last_day=today),0)+(select count(*) from dm_private.papi_island_prizes where student_id=actor and prize_day=today and prize='duel');
 return jsonb_build_object('plan',plan,'unlimited',unlimited,
  'live',jsonb_build_object('used',live_used,'limit',(case when plan='pro' then 3 else 1 end)+live_bonus,'remaining',case when unlimited then 99 else greatest(0,(case when plan='pro' then 3 else 1 end)+live_bonus-live_used) end),
  'papi',jsonb_build_object('used',papi_used,'limit',(case when plan='pro' then 5 else 2 end)+papi_bonus,'remaining',case when unlimited then 99 else greatest(0,(case when plan='pro' then 5 else 2 end)+papi_bonus-papi_used) end),
  'social',public.dm_social_allowed(actor,'duels'));
end $function$;

CREATE OR REPLACE FUNCTION dm_private.duel_kafa_remaining(actor uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select case when dm_private.energy_v2_enabled(actor) then dm_private.energy_v2_remaining(actor,8) else case public.dm_plan(actor,'student')
  when 'premium_pro' then 99
  else greatest(0,(case when public.dm_plan(actor,'student')='pro' then 3 else 1 end)-
   (select count(*)::int from public.dm_live_duels
    where mode='kafa' and matched_at>=dm_private.duel_day_start()
      and actor in (host_id,guest_id))) end end
$function$;

CREATE OR REPLACE FUNCTION dm_private.duel_settle(d dm_live_duels)
 RETURNS dm_live_duels
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 hs jsonb; gs jsonb;
 host_hp int; guest_hp int;
 res text; hr jsonb; gr jsonb; empty jsonb;
 h_fin boolean; g_fin boolean;
 h_fms bigint; g_fms bigint;
begin
 if d.status = 'finished' then return d; end if;

 if d.mode = 'kafa' then
  hs := coalesce(d.host_answers->0, jsonb_build_object('goals', 0, 'conceded', 0, 'difference', 0));
  gs := coalesce(d.guest_answers->0, jsonb_build_object('goals', 0, 'conceded', 0, 'difference', 0));
  if d.forfeit_side = 'host' then res := 'guest';
  elsif d.forfeit_side = 'guest' then res := 'host';
  else
   res := case
    when ((hs->>'difference')::int, (hs->>'goals')::int) > ((gs->>'difference')::int, (gs->>'goals')::int) then 'host'
    when ((hs->>'difference')::int, (hs->>'goals')::int) < ((gs->>'difference')::int, (gs->>'goals')::int) then 'guest'
    else 'draw'
   end;
  end if;
  hr := case when res = 'host' then jsonb_build_object('xp', 300, 'gold', 50) else jsonb_build_object('xp', 0, 'gold', 0) end;
  gr := case when d.vs_papi or d.guest_id is null then jsonb_build_object('xp', 0, 'gold', 0)
             when res = 'guest' then jsonb_build_object('xp', 300, 'gold', 50)
             else jsonb_build_object('xp', 0, 'gold', 0) end;
  if (d.vs_papi or d.kind='papi') and exists(select 1 from public.dm_energy_v2_spends e where e.student_id=d.host_id and e.request_id=d.id and e.activity='papi_duel') then
   hr:=case when res='host' and (hr->>'xp')::int>0 then jsonb_build_object('xp',200,'gold',0) else jsonb_build_object('xp',0,'gold',0) end;
  end if;
  if (hr->>'xp')::int > 0 then perform dm_private.duel_award(d.host_id, d.id, 'host', (hr->>'xp')::int, (hr->>'gold')::int); end if;
  if (gr->>'xp')::int > 0 then perform dm_private.duel_award(d.guest_id, d.id, 'guest', (gr->>'xp')::int, (gr->>'gold')::int); end if;
  update public.dm_live_duels
  set status = 'finished',
      outcome = res,
      finished_at = now(),
      host_reward = hs || hr,
      guest_reward = gs || gr
  where id = d.id returning * into d;
  return d;
 end if;

 select coalesce(jsonb_agg('{}'::jsonb), '[]'::jsonb) into empty from generate_series(1, jsonb_array_length(d.questions));

 if d.mode in ('snow','fish','gallop') then
  hs := dm_private.duel_arcade_score(case when d.mode='gallop' then dm_private.duel_gallop_deck(d.questions,true) else d.questions end, d.host_answers);
  gs := dm_private.duel_arcade_score(case when d.mode='gallop' then dm_private.duel_gallop_deck(d.questions,false) else d.questions end, d.guest_answers);
  host_hp := greatest(0, 3 - (hs->>'errors')::int);
  guest_hp := greatest(0, 3 - (gs->>'errors')::int);
  res := case
   when d.forfeit_side = 'host' then 'guest'
   when d.forfeit_side = 'guest' then 'host'
   when d.host_answers->-1->>'c' = '-1' or host_hp = 0 then 'guest'
   when d.guest_answers->-1->>'c' = '-1' or guest_hp = 0 then 'host'
   when (hs->>'correct')::int > (gs->>'correct')::int then 'host'
   when (gs->>'correct')::int > (hs->>'correct')::int then 'guest'
   else 'draw'
  end;
 elsif coalesce(d.mode, 'classic') = 'race' then
  hs := dm_private.duel_race_score(d.questions, coalesce(d.host_answers, empty));
  gs := dm_private.duel_race_score(d.questions, coalesce(case when d.vs_papi then d.papi_answers else d.guest_answers end, empty));
  host_hp := least(100, round((hs->>'correct')::int * 100.0 / greatest(1, (hs->>'target')::int)))::int;
  guest_hp := least(100, round((gs->>'correct')::int * 100.0 / greatest(1, (gs->>'target')::int)))::int;
  h_fin := coalesce((hs->>'finished')::boolean, false);
  g_fin := coalesce((gs->>'finished')::boolean, false);
  h_fms := (hs->>'finishMs')::bigint;
  g_fms := (gs->>'finishMs')::bigint;

  res := case
   when d.forfeit_side = 'host' then 'guest'
   when d.forfeit_side = 'guest' then 'host'
   when h_fin and not g_fin then 'host'
   when g_fin and not h_fin then 'guest'
   when h_fin and g_fin then
    case
     when h_fms < g_fms then 'host'
     when g_fms < h_fms then 'guest'
     when (hs->>'score')::int > (gs->>'score')::int then 'host'
     when (gs->>'score')::int > (hs->>'score')::int then 'guest'
     else 'draw'
    end
   when (hs->>'correct')::int > (gs->>'correct')::int then 'host'
   when (gs->>'correct')::int > (hs->>'correct')::int then 'guest'
   when (hs->>'score')::int > (gs->>'score')::int then 'host'
   when (gs->>'score')::int > (hs->>'score')::int then 'guest'
   when (hs->>'ms')::bigint < (gs->>'ms')::bigint then 'host'
   when (gs->>'ms')::bigint < (hs->>'ms')::bigint then 'guest'
   else 'draw'
  end;
 else
  hs := dm_private.duel_score(d.questions, coalesce(d.host_answers, empty));
  gs := dm_private.duel_score(d.questions, coalesce(case when d.vs_papi then d.papi_answers else d.guest_answers end, empty));
  host_hp := greatest(0, 100 - (gs->>'damage')::int);
  guest_hp := greatest(0, 100 - (hs->>'damage')::int);
  res := case
   when d.forfeit_side = 'host' then 'guest'
   when d.forfeit_side = 'guest' then 'host'
   when host_hp > guest_hp then 'host'
   when guest_hp > host_hp then 'guest'
   when (hs->>'ms')::bigint < (gs->>'ms')::bigint then 'host'
   when (gs->>'ms')::bigint < (hs->>'ms')::bigint then 'guest'
   else 'draw'
  end;
 end if;

 hr := case
  when d.forfeit_side = 'host' then jsonb_build_object('xp', 0, 'gold', 0)
  when d.forfeit_side = 'guest' and res = 'host' then jsonb_build_object('xp', 300, 'gold', 50)
  when d.host_answers is null then jsonb_build_object('xp', 0, 'gold', 0)
  when res = 'host' then jsonb_build_object('xp', 300, 'gold', 50)
  when res = 'draw' then jsonb_build_object('xp', 150, 'gold', 0)
  else jsonb_build_object('xp', 0, 'gold', 0)
 end;
 gr := case
  when d.vs_papi or d.guest_id is null then jsonb_build_object('xp', 0, 'gold', 0)
  when d.forfeit_side = 'guest' then jsonb_build_object('xp', 0, 'gold', 0)
  when d.forfeit_side = 'host' and res = 'guest' then jsonb_build_object('xp', 300, 'gold', 50)
  when d.guest_answers is null then jsonb_build_object('xp', 0, 'gold', 0)
  when res = 'guest' then jsonb_build_object('xp', 300, 'gold', 50)
  when res = 'draw' then jsonb_build_object('xp', 150, 'gold', 0)
  else jsonb_build_object('xp', 0, 'gold', 0)
 end;

 if (d.vs_papi or d.kind='papi') and exists(select 1 from public.dm_energy_v2_spends e where e.student_id=d.host_id and e.request_id=d.id and e.activity='papi_duel') then
   hr:=case when res='host' and (hr->>'xp')::int>0 then jsonb_build_object('xp',200,'gold',0) else jsonb_build_object('xp',0,'gold',0) end;
  end if;
  if (hr->>'xp')::int > 0 then perform dm_private.duel_award(d.host_id, d.id, 'host', (hr->>'xp')::int, (hr->>'gold')::int); end if;
 if (gr->>'xp')::int > 0 then perform dm_private.duel_award(d.guest_id, d.id, 'guest', (gr->>'xp')::int, (gr->>'gold')::int); end if;

 update public.dm_live_duels
 set status = 'finished',
     outcome = res,
     finished_at = now(),
     host_reward = hr || jsonb_build_object('hp', host_hp) || hs,
     guest_reward = gr || jsonb_build_object('hp', guest_hp) || gs
 where id = d.id returning * into d;
 return d;
end $function$;
