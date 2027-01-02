-- Native duel starts are reserved; the verified game entry performs the single energy debit.
CREATE OR REPLACE FUNCTION public.dm_virtual_duel_native_start(p_token text, p_bot smallint, p_game text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; r public.dm_virtual_duel_runs; used integer; today_used integer; plan text; current_level integer; needed integer; game_native text; run_key uuid;
begin
 s:=dm_private.rpc_ogrenci(p_token,'');
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id=s.id for update;
 if not exists(select 1 from public.dm_virtual_league_rivals b where b.bot_id=p_bot and b.active) then
  return jsonb_build_object('ok',false,'message','Sanal rakip bulunamadı.'); end if;
 game_native:=case p_game when 'kelime' then 'ky' when 'hafiza' then 'hafiza' when 'bosluk' then 'bosluk' when 'asmaca' then 'asmaca' when 'jeopardy' then 'jp' when 'yagmur' then 'yagmur' else null end;
 needed:=case p_game when 'kelime' then 3 when 'hafiza' then 6 when 'bosluk' then 11 when 'asmaca' then 14 when 'jeopardy' then 22 when 'yagmur' then 28 else 999 end;
 if game_native is null then return jsonb_build_object('ok',false,'message','Bu oyunun gerçek düello bağlantısı henüz yok.'); end if;
 select public.dm_student_level(coalesce((e.value->>'totalXp')::numeric,0)) into current_level
 from public.extra_data e where e.student_id=s.id and e.key_name='yo';
 if coalesce(current_level,1)<greatest(5,needed) and not public.dm_level_early_access(s.id) then return jsonb_build_object('ok',false,'message','Bu oyun seviyende henüz açılmadı.'); end if;
 select * into r from public.dm_virtual_duel_runs where student_id=s.id and completed_at is null order by created_at desc limit 1;
 if r.id is not null then
  if not r.native_mode then
  update public.dm_virtual_duel_runs set native_mode=true, game_key=p_game,bot_id=p_bot,questions='[]'::jsonb,next_index=0,correct_count=0 where id=r.id;
  r.game_key:=p_game;
  r.bot_id:=p_bot;
 end if;
  return jsonb_build_object('ok',true,'runId',r.id,'game',r.game_key,'botId',r.bot_id,'difficulty',r.difficulty,'resumed',true,'energyMode',dm_private.energy_v2_enabled(s.id),'papiTarget',case when r.difficulty='easy' then 25 else 70 end);
 end if;
 select count(*) into used from public.dm_virtual_duel_runs where student_id=s.id;
 plan:=public.dm_plan(s.id,'student');
 if not dm_private.energy_v2_enabled(s.id) and used>=2 and plan='free' then return jsonb_build_object('ok',false,'paywall',true,'message','İki ücretsiz düello hakkın tamamlandı.'); end if;
 select count(*) into today_used from public.dm_virtual_duel_runs where student_id=s.id
 and created_at>=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
 if not dm_private.energy_v2_enabled(s.id) and used>=2 and plan='pro' and today_used>=5 then return jsonb_build_object('ok',false,'paywall',true,'message','Pro günlük düello hakkın doldu.'); end if;
 if dm_private.energy_v2_enabled(s.id) then
   if p_game='asmaca' then return jsonb_build_object('ok',false,'message','Bu oyun enerji sisteminde henüz düelloya hazır değil.');end if;
   if dm_private.energy_v2_remaining(s.id,5)=0 then return jsonb_build_object('ok',false,'message','Papi ile düello için 5 enerji gerekli.','energyMode',true);end if;
 end if;
 insert into public.dm_virtual_duel_runs(student_id,bot_id,game_key,attempt_no,difficulty,questions,bot_score,native_mode)
 values(s.id,p_bot,p_game,used+1,case when used=0 then 'easy' else 'hard' end,'[]'::jsonb,
 case when used=0 then 2 else 4 end,true) returning id into run_key;
 return jsonb_build_object('ok',true,'runId',run_key,'game',p_game,'botId',p_bot,'difficulty',case when used=0 then 'easy' else 'hard' end,'papiTarget',case when used=0 then 25 else 70 end,'energyMode',dm_private.energy_v2_enabled(s.id),'freeRemaining',case when dm_private.energy_v2_enabled(s.id) then dm_private.energy_v2_remaining(s.id,5) else greatest(0,1-used) end);
end $function$;
CREATE OR REPLACE FUNCTION public.dm_virtual_duel_native_complete(p_token text, p_duel uuid, p_native_run text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students;r public.dm_virtual_duel_runs;proof public.dm_game_reward_runs;game_native text;
win boolean; bonus_x integer:=0; bonus_g integer:=0; v jsonb; ver bigint; day text; target integer;
begin
 s:=dm_private.rpc_ogrenci(p_token,'');
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 select * into r from public.dm_virtual_duel_runs where id=p_duel and student_id=s.id for update;
 if r.id is null or not r.native_mode then return jsonb_build_object('ok',false,'message','Gerçek oyun düellosu bulunamadı.'); end if;
 if r.completed_at is not null then return jsonb_build_object('ok',true,'duplicate',true,'finished',true,'won',r.won,'xp',r.xp,'gold',r.gold,'nativeRun',r.native_run_id); end if;
 game_native:=case r.game_key when 'kelime' then 'ky' when 'jeopardy' then 'jp' else r.game_key end;
 if p_native_run is null or length(p_native_run)>90 or length(p_native_run)<10 then return jsonb_build_object('ok',false,'message','Geçerli oyun sonucu gerekli.'); end if;
 if dm_private.energy_v2_enabled(s.id) and not exists(select 1 from dm_private.energy_v2_native_bindings b join public.dm_energy_v2_spends e on e.student_id=b.student_id and e.request_id=md5('virtual:'||b.duel_id)::uuid and e.activity='papi_duel' where b.student_id=s.id and b.duel_id=p_duel and b.run_key=p_native_run) then return jsonb_build_object('ok',false,'message','Düello enerji kaydı doğrulanamadı.');end if;
 select * into proof from public.dm_game_reward_runs n where n.student_id=s.id and n.run_id=p_native_run and n.game_key=game_native and n.created_at>=r.created_at and n.created_at<r.created_at+interval '3 hours';
 if proof.run_id is null then
 return jsonb_build_object('ok',false,'message','Oyun sonucu henüz doğrulanmadı.'); end if;
 if exists(select 1 from public.dm_game_reward_runs n where n.student_id=s.id and n.game_key=game_native and n.created_at>=r.created_at and n.created_at<proof.created_at and n.run_id<>p_native_run) then
 return jsonb_build_object('ok',false,'message','Bu düello için ilk tamamlanan oyunun sonucu kullanılmalıdır.'); end if;
 target:=case when r.difficulty='easy' then 25 else 70 end;
 win:=proof.xp>=target;
 if win then
  bonus_x:=least(120,greatest(0,round(120.0*least(1,proof.xp::numeric/120))::integer));
  bonus_g:=least(50,greatest(0,round(50.0*least(1,proof.xp::numeric/120))::integer));
 end if;
 if win and exists(select 1 from public.dm_energy_v2_spends where student_id=s.id and request_id=md5('virtual:'||r.id)::uuid and activity='papi_duel') then bonus_x:=200;bonus_g:=0;end if;
 if bonus_x>0 then
  select value into v from public.extra_data where student_id=s.id and key_name='yo' for update;
  if v is null then bonus_x:=0;bonus_g:=0;
  else
   day:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
   ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1);
   v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+bonus_x,'altin',coalesce((v->>'altin')::numeric,0)+bonus_g,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
   v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
   v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+bonus_x));
   v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
   v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+bonus_x));
   update public.extra_data set value=v,updated_at=now() where student_id=s.id and key_name='yo';
   insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold) values(s.id,r.id::text,'virtual_duel_native',0,'{}',bonus_x,bonus_g) on conflict do nothing;
  end if;
 end if;
 update public.dm_virtual_duel_runs set completed_at=now(),native_run_id=p_native_run,won=win,xp=bonus_x,gold=bonus_g where id=r.id;
 return jsonb_build_object('ok',true,'finished',true,'won',win,'xp',bonus_x,'gold',bonus_g,'playerScore',proof.xp,'papiTarget',target,'yo',v,'verified',true);
end $function$;