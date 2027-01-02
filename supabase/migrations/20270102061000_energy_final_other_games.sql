-- Remaining non-exclusive server games use the same five-energy wallet.
CREATE OR REPLACE FUNCTION public.dm_game_access(actor uuid, game_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare p text; joined date; today date:=(now() at time zone 'Europe/Istanbul')::date;
 beginning timestamptz:=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
 n int; lim int; expires date;
begin
 if game_key='word-goal' and not exists(select 1 from public.teacher_portal_guests g where g.student_id=actor) then return public.dm_goal3d_access(actor); end if;
 p:=dm_private.game_preview_plan(actor);
 if dm_private.energy_v2_enabled(actor) and not exists(select 1 from public.teacher_portal_guests where student_id=actor) and game_key in ('word-match','cloud-flight','word-blocks','papizzle','rally','tower','word-goal') then
  return jsonb_build_object('plan',p,'premium',p='premium_pro','energyMode',true,'cost',5,'limit',dm_private.energy_v2_remaining(actor,5),'remaining',dm_private.energy_v2_remaining(actor,5),'period','energy');
 end if;
 select (coalesce(t.created_at,s.created_at) at time zone 'Europe/Istanbul')::date into joined
 from public.students s left join public.teacher_portal_guests g on g.student_id=s.id
 left join public.teacher_portal_access a on a.id=g.access_id
 left join public.teachers t on t.id=a.teacher_id where s.id=actor;
 if joined is null then raise exception 'Öğrenci oturumu gerekli.'; end if;
 expires:=greatest(joined,date '2026-11-14')+3;
 lim:=case when p='premium_pro' then 999 when p='pro' then 5 when public.dm_game_trial_active(joined,today) then 1 else 0 end;
 -- premium-ad-plays-v1
 if p<>'premium_pro' then
  lim:=lim+(select count(*)::int from dm_ad_rewards.premium_offers where student_id=actor and game=game_key and reward_day=today and redeemed_at is not null);
 end if;
 if game_key='papizzle' then
  lim:=lim+(select count(*) from dm_private.papi_island_prizes where student_id=actor and prize_day=today and prize='papizzle');
 end if;
 case game_key
 when 'word-match' then select count(*) into n from public.dm_premium_match_runs where student_id=actor and started_at>=beginning;
 when 'cloud-flight' then select count(*) into n from public.dm_cloud_runs where student_id=actor and started_at>=beginning;
 when 'word-blocks' then select count(*) into n from public.dm_blocks_runs where student_id=actor and started_at>=beginning;
 when 'papizzle' then select count(*) into n from public.dm_papizzle_runs where student_id=actor and started_at>=beginning;
 when 'rally' then select count(*) into n from public.dm_rally_runs where student_id=actor and created_at>=beginning;
 when 'tower' then select count(*) into n from public.dm_tower_runs where student_id=actor and started_at>=beginning;
 when 'word-goal' then select count(*) into n from public.dm_goal_runs where student_id=actor and started_at>=beginning;
 else raise exception 'Geçersiz oyun.';
 end case;
 return jsonb_build_object('plan',p,'premium',p='premium_pro','limit',lim,'period','day',
 'trialEnds',expires,'remaining',case when p='premium_pro' then 999 else greatest(0,lim-n) end);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_pwm_start(actor uuid, run_key uuid, p_level integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; u public.dm_premium_match_usage; r public.dm_premium_match_runs; prem boolean; available int; ticks int; charge jsonb;
begin
  if run_key is null or p_level is null or p_level<1 or p_level>100 then raise exception 'Geçersiz bölüm.'; end if;
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  insert into public.dm_premium_match_usage(student_id) values(actor) on conflict(student_id) do nothing;
  select * into u from public.dm_premium_match_usage where student_id=actor for update;
  select * into r from public.dm_premium_match_runs where student_id=actor and run_id=run_key;
  if found then return public.dm_pwm_status(actor)||jsonb_build_object('runId',run_key,'replayed',true,'words',(select jsonb_agg(jsonb_build_object('en',english,'tr',turkish)) from public.dm_premium_course_words(least(160,ceil(r.level_no*1.6)::int)) where length(english) between 2 and 14 and length(turkish)<=24)); end if;
  if p_level>u.level_no then raise exception 'Bu bölüm henüz açılmadı.'; end if;
  prem:=public.dm_pwm_is_premium(actor);
  if not prem and (public.dm_game_access(actor,'word-match')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.'; end if;
  if dm_private.energy_v2_enabled(actor) then
   charge:=public.dm_energy_v2_spend(actor,md5('pwm:'||run_key)::uuid,'free_game');
   if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
  else
  ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
  available:=public.dm_pwm_energy(st);
  if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;
  update public.students set energy=available-5,
    energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
    where id=actor;
  insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,-5,available-5,'premium-kelime:'||run_key);
  end if;
  insert into public.dm_premium_match_runs(student_id,run_id,premium,level_no,v2) values(actor,run_key,prem,p_level,true);
  if not prem then update public.dm_premium_match_usage set free_used=least(3,free_used+1),updated_at=now() where student_id=actor; end if;
  return public.dm_pwm_status(actor)||jsonb_build_object('runId',run_key,'replayed',false,'words',(select jsonb_agg(jsonb_build_object('en',english,'tr',turkish)) from public.dm_premium_course_words(least(160,ceil(p_level*1.6)::int)) where length(english) between 2 and 14 and length(turkish)<=24));
end $function$;

CREATE OR REPLACE FUNCTION public.dm_papizzle_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; p public.dm_papizzle_progress; r public.dm_papizzle_runs;
  charge jsonb; prem boolean; available integer; ticks integer; board_size integer; tiles jsonb; targets integer[];
begin
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select * into r from public.dm_papizzle_runs where student_id=actor and run_id=run_key;
  if not found then
    insert into public.dm_papizzle_progress(student_id) values(actor) on conflict do nothing;
    select * into p from public.dm_papizzle_progress where student_id=actor;
    prem:=public.dm_pwm_is_premium(actor);
    if not prem and (public.dm_game_access(actor,'papizzle')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.'; end if;
    if dm_private.energy_v2_enabled(actor) then
      charge:=public.dm_energy_v2_spend(actor,md5('papizzle:'||run_key)::uuid,'free_game');
      if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
    else
    available:=public.dm_pwm_energy(st);
    if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;
    end if;
    board_size:=coalesce((array[6,9,12])[p.level_no],16);

    with bank as (
      select distinct on (lower(trim(english))) trim(english) as en, trim(turkish) as tr
      from public.dm_premium_course_words(p.level_no)
      where true and trim(english) ~ '^[A-Za-z][A-Za-z'' -]{1,23}$'
        and length(trim(turkish)) between 2 and 20 and trim(turkish) !~ '[,;/()]'
      order by lower(trim(english)), random()
    ), distinct_meanings as (
      select distinct on (lower(tr)) en,tr from bank order by lower(tr), random()
    ), board as (
      select en,tr,(row_number() over(order by random())-1)::integer as slot from distinct_meanings
      order by slot limit board_size
    )
    select jsonb_agg(jsonb_build_object('en',en,'tr',tr) order by slot),
      array_agg(slot order by random()) into tiles,targets from board;
    if coalesce(cardinality(targets),0)<>board_size then
      raise exception 'Geçersiz bölüm. Yeterli kelime bulunamadı.';
    end if;

    if not dm_private.energy_v2_enabled(actor) then
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,
      energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
      where id=actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
      values(actor,-5,available-5,'premium-papizzle:'||run_key);
    end if;
    if not prem then update public.dm_papizzle_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
    insert into public.dm_papizzle_runs(student_id,run_id,level_no,tiles,target_order)
      values(actor,run_key,p.level_no,tiles,targets) returning * into r;
  end if;
  return public.dm_papizzle_status(actor)||jsonb_build_object(
    'runId',run_key,'playedLevel',r.level_no,'tiles',r.tiles,'order',r.target_order);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_cloud_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; u public.dm_cloud_progress; r public.dm_cloud_runs;
  charge jsonb; prem boolean; available int; ticks int; questions jsonb; more boolean; batch_size int;
begin
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select * into r from public.dm_cloud_runs where student_id=actor and run_id=run_key;
  if not found then
    insert into public.dm_cloud_progress(student_id) values(actor) on conflict do nothing;
    select * into u from public.dm_cloud_progress where student_id=actor;
    if u.completed and u.level_no>=160 then raise exception 'Geçersiz bölüm. Tüm uçuş rotası tamamlandı.'; end if;
    batch_size:=public.dm_cloud_level_size(u.level_no);
    prem:=public.dm_pwm_is_premium(actor);
    if not prem and (public.dm_game_access(actor,'cloud-flight')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.'; end if;
    if dm_private.energy_v2_enabled(actor) then
      charge:=public.dm_energy_v2_spend(actor,md5('cloud:'||run_key)::uuid,'free_game');
      if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
    else
    available:=public.dm_pwm_energy(st);
    if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;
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
            order by same_class desc, random() limit 2
          ) d
        ) options order by random()
      ) as opts from targets t
    )
    select jsonb_agg(jsonb_build_object('en',en,'options',opts,'answer',array_position(opts,tr)-1)
      order by class_no,unit_no,lower(en)), (select count(*)>batch_size from page) into questions,more
      from choices where cardinality(opts)=3;
    more:=u.level_no<160;
    if questions is null then raise exception 'Geçersiz bölüm. Yeni kelime bulunamadı.'; end if;

    if not dm_private.energy_v2_enabled(actor) then
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,
      energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
      where id=actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
      values(actor,-5,available-5,'premium-bulut:'||run_key);
    end if;
    if not prem then update public.dm_cloud_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
    insert into public.dm_cloud_runs(student_id,run_id,level_no,rounds,has_more)
      values(actor,run_key,u.level_no,questions,more) returning * into r;
  end if;
  return public.dm_cloud_status(actor)||jsonb_build_object('runId',run_key,'playedLevel',r.level_no,'result',r.result,
    'rounds',r.rounds);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_blocks_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; u public.dm_blocks_progress; r public.dm_blocks_runs;
  charge jsonb; prem boolean; available int; ticks int; questions jsonb; more boolean; batch_size int; repeated jsonb; first_lane int; repeat_lane int;
begin
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select * into r from public.dm_blocks_runs where student_id=actor and run_id=run_key;
  if not found then
    insert into public.dm_blocks_progress(student_id) values(actor) on conflict do nothing;
    select * into u from public.dm_blocks_progress where student_id=actor;
    if u.completed and u.level_no>=160 then raise exception 'Geçersiz bölüm. Tüm uçuş rotası tamamlandı.'; end if;
    batch_size:=public.dm_cloud_level_size(u.level_no)-case when u.level_no>=2 then 1 else 0 end;
    prem:=public.dm_pwm_is_premium(actor);
    if not prem and (public.dm_game_access(actor,'word-blocks')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.'; end if;
    if dm_private.energy_v2_enabled(actor) then
      charge:=public.dm_energy_v2_spend(actor,md5('blocks:'||run_key)::uuid,'free_game');
      if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
    else
    available:=public.dm_pwm_energy(st);
    if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;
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
            order by same_class desc, random() limit 2
          ) d
        ) options order by random()
      ) as opts from targets t
    )
    select jsonb_agg(jsonb_build_object('en',en,'options',opts,'answer',array_position(opts,tr)-1)
      order by class_no,unit_no,lower(en)), (select count(*)>batch_size from page) into questions,more
      from choices where cardinality(opts)=3;
    more:=u.level_no<160;
    if questions is null then raise exception 'Geçersiz bölüm. Yeni kelime bulunamadı.'; end if;

    -- Insert a repeat without advancing the Word Bank cursor for it.
    if u.level_no>=2 and jsonb_array_length(questions)>=2 then
      repeated:=questions->0;
      first_lane:=(repeated->>'answer')::int;
      repeat_lane:=case when first_lane=2 then 1 else first_lane+1 end;
      repeated:=jsonb_set(repeated,array['options',first_lane::text],repeated->'options'->repeat_lane);
      repeated:=jsonb_set(repeated,array['options',repeat_lane::text],questions->0->'options'->first_lane);
      repeated:=repeated||jsonb_build_object('repeat',true,'answer',repeat_lane);
      questions:=jsonb_build_array(questions->0,questions->1,repeated)
        ||(questions-0-0);
    end if;
    select jsonb_agg(q||jsonb_build_object('color',(array[0,1,0,2,3,2])[(ord::int-1)%6+1]) order by ord)
      into questions from jsonb_array_elements(questions) with ordinality as rounds(q,ord);

    if not dm_private.energy_v2_enabled(actor) then
    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,
      energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
      where id=actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
      values(actor,-5,available-5,'premium-blok:'||run_key);
    end if;
    if not prem then update public.dm_blocks_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
    insert into public.dm_blocks_runs(student_id,run_id,level_no,rounds,has_more)
      values(actor,run_key,u.level_no,questions,more) returning * into r;
  end if;
  return public.dm_blocks_status(actor)||jsonb_build_object('runId',run_key,'playedLevel',r.level_no,'result',r.result,
    'rounds',r.rounds);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_tower_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; u public.dm_tower_progress; r public.dm_tower_runs;
  charge jsonb; prem boolean; available int; ticks int; questions jsonb; more boolean; batch_size int;
begin
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select * into r from public.dm_tower_runs where student_id=actor and run_id=run_key;
  if not found then
    insert into public.dm_tower_progress(student_id) values(actor) on conflict do nothing;
    select * into u from public.dm_tower_progress where student_id=actor;
    select * into r from public.dm_tower_runs where student_id=actor and result is null order by started_at desc limit 1;
    if found then return public.dm_tower_status(actor)||jsonb_build_object('runId',r.run_id,'playedLevel',r.level_no,'result',r.result,'rounds',r.rounds); end if;
    if u.completed and u.level_no>=168 then raise exception 'Geçersiz bölüm. Tüm oyun rotası tamamlandı.'; end if;
    batch_size:=12;
    prem:=public.dm_pwm_is_premium(actor);
    if not prem and (public.dm_game_access(actor,'tower')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.'; end if;
    if dm_private.energy_v2_enabled(actor) then
      charge:=public.dm_energy_v2_spend(actor,md5('tower:'||run_key)::uuid,'free_game');
      if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Oyuna başlamak için 5 enerji gerekli.';end if;
    else
    available:=public.dm_pwm_energy(st);
    if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;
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
      values(actor,-5,available-5,'premium-tower:'||run_key);
    end if;
    if not prem then update public.dm_tower_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
    insert into public.dm_tower_runs(student_id,run_id,level_no,rounds,has_more)
      values(actor,run_key,u.level_no,questions,more) returning * into r;
  end if;
  return public.dm_tower_status(actor)||jsonb_build_object('runId',run_key,'playedLevel',r.level_no,'result',r.result,
    'rounds',r.rounds);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_rally_start(actor uuid, run_key uuid, class_id integer, unit_ids integer[], question_deck jsonb, pace text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students;r public.dm_rally_runs;available int;ticks int;v jsonb;charge jsonb;
begin
 select * into st from public.students where id=actor and status='approved' and role='student' for update;
 if not found then raise exception 'Öğrenci hesabı gerekli.';end if;
 select value into v from public.extra_data where student_id=actor and key_name='yo';

 select * into r from public.dm_rally_runs where id=run_key;
 if found then if r.student_id<>actor then raise exception 'Yarış bulunamadı.';end if;return public.dm_rally_view(r);end if;
 if class_id is null or class_id not between 1 and 10 or cardinality(unit_ids) not between 1 and 10 or exists(select 1 from unnest(unit_ids) u where u is null or u not between 1 and 100) or pace not in ('easy','normal','hard') or jsonb_typeof(question_deck) is distinct from 'array' or jsonb_array_length(question_deck) not in (12,15) then raise exception 'Geçerli sınıf, ünite ve 12 veya 15 kelime gerekli.';end if;
 if exists(select 1 from jsonb_array_elements(question_deck) q where jsonb_typeof(q->'options') is distinct from 'array' or jsonb_array_length(q->'options')<>3 or (q->>'answer')::int not between 0 and 2 or nullif(q->>'word','') is null) then raise exception 'Geçersiz yarış kelimeleri.';end if;
 if (select count(*) from public.dm_rally_runs where student_id=actor and created_at>now()-interval '1 minute')>=5 then raise exception 'Yeni yarış için kısa bir süre bekle.';end if;
 if (public.dm_game_access(actor,'rally')->>'remaining')::int<=0 then raise exception 'Ücretsiz oyun hakkın bitti. Daha fazla oynamak için Pro ol.';end if;
 if dm_private.energy_v2_enabled(actor) then
  charge:=public.dm_energy_v2_spend(actor,md5('rally:'||run_key)::uuid,'free_game');
  if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Yarışa başlamak için 5 enerji gerekli.';end if;
  insert into public.dm_rally_runs(id,student_id,class_no,units,difficulty,deck) values(run_key,actor,class_id,unit_ids,pace,question_deck) returning * into r;
  return public.dm_rally_view(r)||charge||jsonb_build_object('energyMax',st.energy_max,'energyMode',true,'cost',5);
 end if;
 ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900));
 available:=case when st.energy>=st.energy_max then st.energy else least(st.energy_max,st.energy+ticks) end;
 if available<3 then raise exception 'Yarışa başlamak için 3 enerji gerekli.';end if;
 insert into public.dm_rally_runs(id,student_id,class_no,units,difficulty,deck) values(run_key,actor,class_id,unit_ids,pace,question_deck) returning * into r;
 update public.students set energy=available-3,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=actor;
 insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,-3,available-3,'ralli:'||run_key);
 return public.dm_rally_view(r)||jsonb_build_object('energy',available-3,'energyMax',st.energy_max);
end $function$;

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
  access jsonb;
  reply jsonb := '{}'::jsonb;
  graded jsonb;
  good boolean;
  balance jsonb;
  revision bigint; charge jsonb; energy_mode boolean;
begin
  select * into player from public.students where id=p_actor and role='student'
    and status='approved' and frozen_at is null for update;
  if not found or coalesce(player.profile->>'teacher_portal_guest','false')='true' then
    return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
  end if;
  plan := public.dm_plan(p_actor,'student'); energy_mode:=dm_private.energy_v2_enabled(p_actor);
  cap := case (case when dm_private.chest_play(p_actor) then 'premium_pro' else plan end) when 'premium_pro' then null when 'pro' then 5 else 2 end;
  if cap is not null and plan='free' then cap:=cap+dm_private.personal_ad_credits(p_actor,'kartopu',today); end if;
  if now()<opens_at and plan is distinct from 'premium_pro' then
    return jsonb_build_object('ok',false,'code','early','launchAt',opens_at,'serverNow',now(),
      'message','Erken erişim Premium Pro ile açılır.');
  end if;
  if energy_mode then cap:=null;end if;
  select * into state from dm_private.kartopu_progress where student_id=p_actor for update;
  if not found then
    state.reward_day:=today; state.plays:=0; state.stage:=0; state.unit:=0; state.word_key:='';
  elsif state.reward_day<>today then
    state.reward_day:=today; state.plays:=0;
  end if;
  access := jsonb_build_object('ok',true,'plan',plan,'remaining',
    case when energy_mode then dm_private.energy_v2_remaining(p_actor,5) when cap is not null then greatest(0,cap-state.plays) end,'launchAt',opens_at,'serverNow',now());
  if energy_mode then access:=access||jsonb_build_object('energyMode',true,'cost',5);end if;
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
    if energy_mode then
     if exists(select 1 from public.dm_energy_v2_spends where student_id=p_actor and request_id=md5('kartopu:'||p_run)::uuid) then return jsonb_build_object('ok',false,'code','closed','message','Bu tur kapanmış.');end if;
     charge:=public.dm_energy_v2_spend(p_actor,md5('kartopu:'||p_run)::uuid,'free_game');
     if not coalesce((charge->>'ok')::boolean,false) then return access||charge||jsonb_build_object('code','energy','message','Oynamak için 5 enerji gerekli.');end if;
     access:=access||charge;
    elsif cap is not null then state.plays:=state.plays+1;end if;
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

  reply:=access||reply||jsonb_build_object('remaining',case when energy_mode then dm_private.energy_v2_remaining(p_actor,5) when cap is not null then greatest(0,cap-state.plays) end,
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
  v_response jsonb;
  v_wallet jsonb; charge jsonb; energy_mode boolean;
begin
  if not exists (
    select 1 from public.students where id=p_actor and role='student' and status='approved'
      and frozen_at is null and lower(username)<>'dijimedu_demo'
  ) then return jsonb_build_object('ok',false,'status',403,'mesaj','Kişisel öğrenci hesabı gerekli.'); end if;

  perform pg_advisory_xact_lock(hashtextextended('dortnala:'||p_actor::text,0));
  v_now := clock_timestamp();
  v_today := date_trunc('day',v_now at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_plan := public.dm_plan(p_actor,'student');energy_mode:=dm_private.energy_v2_enabled(p_actor);
  v_limit := case v_plan when 'premium_pro' then null when 'pro' then 5 else 2 end;
  if v_plan='free' then v_limit:=v_limit+dm_private.personal_ad_credits(p_actor,'dortnala',(v_now at time zone 'Europe/Istanbul')::date); end if;
  select count(*) into v_used from public.dm_dortnala_runs where student_id=p_actor and started_at>=v_today;
  select (level_no+1)%12 into v_level from public.dm_dortnala_runs
    where student_id=p_actor and result='win' order by started_at desc limit 1;
  v_level := coalesce(v_level,0);
  if energy_mode then v_limit:=null;end if;
  v_response := jsonb_build_object('ok',true,'plan',v_plan,'limit',v_limit,'used',v_used,'nextLevel',v_level);
  if energy_mode then v_response:=v_response||jsonb_build_object('energyMode',true,'cost',5,'remaining',dm_private.energy_v2_remaining(p_actor,5));end if;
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

    if energy_mode then
     charge:=public.dm_energy_v2_spend(p_actor,md5('dortnala:'||p_run)::uuid,'free_game');
     if not coalesce((charge->>'ok')::boolean,false) then return v_response||charge||jsonb_build_object('status',409,'code','energy','mesaj','Oynamak için 5 enerji gerekli.');end if;
     v_response:=v_response||charge||jsonb_build_object('remaining',dm_private.energy_v2_remaining(p_actor,5));
    end if;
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