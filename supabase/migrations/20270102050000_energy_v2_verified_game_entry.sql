create table if not exists dm_private.energy_v2_native_bindings (
 student_id uuid not null references public.students(id) on delete cascade,
 duel_id uuid primary key references public.dm_virtual_duel_runs(id) on delete cascade,
 run_key text not null, unique(student_id,run_key)
);
alter table dm_private.energy_v2_native_bindings enable row level security;
revoke all on dm_private.energy_v2_native_bindings from public,anon,authenticated;
grant select,insert on dm_private.energy_v2_native_bindings to service_role;
-- Verified game entry, called by the trusted game API only. Never charge parkur
-- here: parkur has a separate question ledger. Teacher portal uses its own RPC.
create or replace function public.dm_personal_verified_start(actor uuid,run_key text,game_code text,cls integer,unit_ids integer[],stop_id integer,tasks jsonb,p_virtual_duel uuid default null) returns jsonb language plpgsql set search_path='' as $$
declare st public.students; prior public.dm_verified_runs; result jsonb; charge jsonb; activity text:='free_game'; request_id uuid;
begin
 if game_code not in ('ky','jp','bosluk','hafiza','yagmur','kelimebul','eslestirme','tren','harfbahcesi','kp','dikte','cumle','ba') then raise exception 'Geçersiz oyun';end if;
 if not dm_private.energy_v2_enabled(actor) or game_code='ba' or stop_id<>0 then return public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);end if;
 select * into st from public.students where id=actor and status='approved' and role='student' and frozen_at is null for update;
 if not found or coalesce(st.profile->>'teacher_portal_guest','false')='true' then raise exception 'Öğrenci oturumu gerekli';end if;
 select * into prior from public.dm_verified_runs where student_id=actor and run_id=run_key;
 if found then
   result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
   return result||jsonb_build_object('energyMode',true,'duplicate',true,'enerjiKalan',st.energy,'enerjiMax',st.energy_max,'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=actor),0));
 end if;
 request_id:=md5('verified:'||run_key)::uuid;
 if p_virtual_duel is not null then
   if not exists(select 1 from public.dm_virtual_duel_runs r where r.student_id=actor and r.id=p_virtual_duel and r.native_mode and r.completed_at is null and r.created_at>now()-interval '3 hours' and (case r.game_key when 'kelime' then 'ky' when 'jeopardy' then 'jp' else r.game_key end)=game_code) then raise exception 'Sanal düello doğrulanamadı';end if;
   -- A native duel is one paid game. Consume its charge at most once and
   -- bind one verified game run to it so unrelated games cannot reuse it.
   insert into dm_private.energy_v2_native_bindings(student_id,duel_id,run_key) values(actor,p_virtual_duel,run_key) on conflict do nothing;
   if not exists(select 1 from dm_private.energy_v2_native_bindings b where b.student_id=actor and b.duel_id=p_virtual_duel and b.run_key=dm_personal_verified_start.run_key) then raise exception 'Bu düellonun oyunu zaten başlatıldı';end if;
   activity:='papi_duel';request_id:=md5('virtual:'||p_virtual_duel)::uuid;
 end if;
 charge:=public.dm_energy_v2_spend(actor,request_id,activity);
 if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oynamak için 5 enerji gerekli';end if;
 result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
 return result||jsonb_build_object('energyMode',true,'enerjiKalan',(charge->>'energy')::int,'enerjiMax',st.energy_max,'paidEnergy',(charge->>'paidEnergy')::bigint,'eklenen',-((charge->>'regularSpent')::int+(charge->>'paidSpent')::int));
end;$$;
revoke all on function public.dm_personal_verified_start(uuid,text,text,integer,integer[],integer,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.dm_personal_verified_start(uuid,text,text,integer,integer[],integer,jsonb,uuid) to service_role;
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
  RETURN result||jsonb_build_object('enerjiKalan',s.energy,'enerjiMax',s.energy_max,'duplicate',true)||case when dm_private.energy_v2_enabled(actor) then jsonb_build_object('energyMode',true,'paidEnergy',coalesce((select balance from public.dm_paid_energy_wallets where student_id=actor),0)) else '{}'::jsonb end;
 END IF;
 IF dm_private.energy_v2_enabled(actor) THEN
  charge:=public.dm_energy_v2_spend(actor,md5('arcade:'||game_code||':'||run_key)::uuid,'free_game');
  IF NOT coalesce((charge->>'ok')::boolean,false) THEN RAISE EXCEPTION 'Oynamak için 5 enerji gerekli.'; END IF;
  result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
  RETURN result||jsonb_build_object('enerjiKalan',(charge->>'energy')::int,'enerjiMax',s.energy_max,'energyMode',true,'paidEnergy',(charge->>'paidEnergy')::bigint,'eklenen',-((charge->>'regularSpent')::int+(charge->>'paidSpent')::int));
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