-- Opt-in non-native virtual duels and legacy two-player match flows.
create or replace function dm_private.energy_v2_match_charge(p_actor uuid,p_match uuid) returns void language plpgsql set search_path='' as $$
declare charge jsonb;
begin
 if dm_private.energy_v2_enabled(p_actor) then
  charge:=public.dm_energy_v2_spend(p_actor,md5('match:'||p_match)::uuid,'live_duel');
  if not coalesce((charge->>'ok')::boolean,false) then raise exception 'Karşılaşma için 8 enerji gerekli.';end if;
 else perform public.dm_match_energy(p_actor);end if;
end;$$;
revoke all on function dm_private.energy_v2_match_charge(uuid,uuid) from public,anon,authenticated;
grant execute on function dm_private.energy_v2_match_charge(uuid,uuid) to service_role;
CREATE OR REPLACE FUNCTION public.dm_virtual_duel_start(p_token text, p_bot smallint, p_game text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare charge jsonb; s public.students; tries integer; plan text; grade integer; needed integer;
 w record; distractors text[]; opts text[]; qs jsonb:='[]'::jsonb; n integer:=0;
 this_id uuid; this_bot integer; this_difficulty text; active_id uuid;
begin
 s:=dm_private.rpc_ogrenci(p_token,'');
 if s.id is null then return jsonb_build_object('ok',false,'message','Oturum gerekli.'); end if;
 perform 1 from public.students where id=s.id for update;
 if not exists(select 1 from public.dm_virtual_league_rivals where bot_id=p_bot and active) then return jsonb_build_object('ok',false,'message','Rakip bulunamadı.'); end if;
 select coalesce((e.value->>'totalXp')::numeric,0) into grade from public.extra_data e where e.student_id=s.id and e.key_name='yo';
 needed:=case p_game when 'kelime' then 3 when 'hafiza' then 6 when 'bosluk' then 11 when 'asmaca' then 14 when 'jeopardy' then 22 when 'yagmur' then 28 else 999 end;
 if needed=999 then return jsonb_build_object('ok',false,'message','Geçerli düello oyunu seç.'); end if;
 if public.dm_student_level(coalesce(grade,0))<greatest(5,needed) and not public.dm_level_early_access(s.id) then return jsonb_build_object('ok',false,'message','Bu oyun henüz seviyende açılmadı.'); end if;
 select count(*) into tries from public.dm_virtual_duel_runs where student_id=s.id;
 plan:=public.dm_plan(s.id,'student');
 if not dm_private.energy_v2_enabled(s.id) and tries>=2 and plan='free' then return jsonb_build_object('ok',false,'paywall',true,'message','İki ücretsiz düello hakkın tamamlandı.'); end if;
 if not dm_private.energy_v2_enabled(s.id) and tries>=2 and plan='pro' and (select count(*) from public.dm_virtual_duel_runs where student_id=s.id and created_at>=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')>=5 then
  return jsonb_build_object('ok',false,'paywall',true,'message','Pro günlük düello hakkın tamamlandı.'); end if;
 -- An unfinished duel is resumed rather than consuming another play.
 select id into active_id from public.dm_virtual_duel_runs where student_id=s.id and completed_at is null order by created_at desc limit 1;
 if active_id is not null then
  return jsonb_build_object('ok',false,'resume',true,'message','Önce başladığın düelloyu tamamla.'); end if;
 grade:=greatest(1,least(10,coalesce(s.selected_class,s.class_no,5)));
 for w in select english,turkish from public.word_bank
    where active is true and class_no<=grade and nullif(btrim(english),'') is not null and nullif(btrim(turkish),'') is not null
    order by random() limit 6 loop
  select array_agg(d.turkish) into distractors from (
    select turkish from (select distinct turkish from public.word_bank where active is true and class_no<=grade and turkish<>w.turkish and nullif(btrim(turkish),'') is not null) src order by random() limit 2
  ) d;
  if coalesce(array_length(distractors,1),0)<2 then continue; end if;
  select array_agg(v order by random()) into opts from unnest(array[w.turkish,distractors[1],distractors[2]]) v;
  qs:=qs||jsonb_build_array(jsonb_build_object('english',w.english,'options',to_jsonb(opts),'correct',array_position(opts,w.turkish)-1));
  n:=n+1;
 end loop;
 if n<>6 then return jsonb_build_object('ok',false,'message','Düello soruları hazırlanamadı.'); end if;
 this_difficulty:=case when tries=0 then 'easy' else 'hard' end;
 this_bot:=case when this_difficulty='easy' then 2 else 4 end;
 if dm_private.energy_v2_enabled(s.id) then
   this_id:=gen_random_uuid();
   charge:=public.dm_energy_v2_spend(s.id,md5('virtual:'||this_id)::uuid,'papi_duel');
   if not coalesce((charge->>'ok')::boolean,false) then return charge||jsonb_build_object('message','Papi ile düello için 5 enerji gerekli.','energyMode',true);end if;
 else this_id:=gen_random_uuid();end if;
 insert into public.dm_virtual_duel_runs(id,student_id,bot_id,game_key,attempt_no,difficulty,questions,bot_score)
 values(this_id,s.id,p_bot,p_game,tries+1,this_difficulty,qs,this_bot) returning id into this_id;
 return jsonb_build_object('ok',true,'runId',this_id,'difficulty',this_difficulty,'attempt',tries+1,'remaining',case when dm_private.energy_v2_enabled(s.id) then dm_private.energy_v2_remaining(s.id,5) else greatest(0,1-tries) end,
 'game',p_game,'total',6,'question',jsonb_build_object('english',qs->0->>'english','options',qs->0->'options'),'botScore',0,'yourScore',0,'step',0);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_virtual_duel_status(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; count_used integer; plan text; active_run uuid; today_used integer;
begin
 s:=dm_private.rpc_ogrenci(p_token,'');
 if s.id is null then return jsonb_build_object('ok',false,'message','Oturum gerekli.'); end if;
 select count(*) into count_used from public.dm_virtual_duel_runs where student_id=s.id;
 select id into active_run from public.dm_virtual_duel_runs where student_id=s.id and completed_at is null order by created_at desc limit 1;
 select count(*) into today_used from public.dm_virtual_duel_runs where student_id=s.id and created_at>=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
 plan:=public.dm_plan(s.id,'student');
 if dm_private.energy_v2_enabled(s.id) then return jsonb_build_object('ok',true,'used',count_used,'freeRemaining',dm_private.energy_v2_remaining(s.id,5),'plan',plan,'activeRun',active_run,'allowed',active_run is not null or dm_private.energy_v2_remaining(s.id,5)>0,'energyMode',true,'cost',5);end if;
 return jsonb_build_object('ok',true,'used',count_used,'freeRemaining',greatest(0,2-count_used),'plan',plan,
 'activeRun',active_run,'allowed',active_run is not null or count_used<2 or plan='premium_pro' or (plan='pro' and today_used<5));
end $function$;

CREATE OR REPLACE FUNCTION public.dm_virtual_duel_answer(p_token text, p_run uuid, p_choice integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; r public.dm_virtual_duel_runs; q jsonb; idx integer; good boolean; score integer; xp_gain integer:=0; gold_gain integer:=0;
 v jsonb; ver bigint; day text; won_game boolean;
begin
 s:=dm_private.rpc_ogrenci(p_token,'');
 if s.id is null then return jsonb_build_object('ok',false,'message','Oturum gerekli.'); end if;
 select * into r from public.dm_virtual_duel_runs where id=p_run and student_id=s.id for update;
 if r.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if r.completed_at is not null then return jsonb_build_object('ok',true,'finished',true,'duplicate',true,'won',r.won,'xp',0,'gold',0,'totalXp',r.xp,'totalGold',r.gold); end if;
 if p_choice not between 0 and 2 then return jsonb_build_object('ok',false,'message','Geçersiz cevap.'); end if;
 idx:=r.next_index;
 q:=r.questions->idx;good:=(p_choice=(q->>'correct')::integer);
 score:=r.correct_count+case when good then 1 else 0 end;
 update public.dm_virtual_duel_runs set next_index=idx+1,correct_count=score where id=r.id;
 if idx<5 then
 return jsonb_build_object('ok',true,'correct',good,'rightAnswer',q->'options'->>((q->>'correct')::integer),
 'finished',false,'yourScore',score,'botScore',floor((idx+1)*r.bot_score/6.0)::integer,'step',idx+1,
 'question',jsonb_build_object('english',r.questions->(idx+1)->>'english','options',r.questions->(idx+1)->'options'));
 end if;
 won_game:=score>r.bot_score;
 if won_game then xp_gain:=least(120,round(120.0*score/6)::integer);gold_gain:=least(50,round(50.0*score/6)::integer); end if;
 if won_game and exists(select 1 from public.dm_energy_v2_spends where student_id=s.id and request_id=md5('virtual:'||r.id)::uuid and activity='papi_duel') then xp_gain:=200;gold_gain:=0;end if;
 if xp_gain>0 then
  select value into v from public.extra_data where student_id=s.id and key_name='yo' for update;
  if v is not null then
   day:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
   ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1);
   v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+xp_gain,'altin',coalesce((v->>'altin')::numeric,0)+gold_gain,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
   v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
   v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+xp_gain));
   v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
   v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+xp_gain));
   update public.extra_data set value=v,updated_at=now() where student_id=s.id and key_name='yo';
   insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
   values(s.id,r.id::text,'virtual_duel',0,'{}',xp_gain,gold_gain) on conflict do nothing;
  else xp_gain:=0;gold_gain:=0; end if;
 end if;
 update public.dm_virtual_duel_runs set completed_at=now(),won=won_game,xp=xp_gain,gold=gold_gain where id=r.id;
 return jsonb_build_object('ok',true,'finished',true,'duplicate',false,'correct',good,
 'rightAnswer',q->'options'->>((q->>'correct')::integer),'won',won_game,'yourScore',score,'botScore',r.bot_score,
 'xp',xp_gain,'gold',gold_gain,'yo',v);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_match_action(actor uuid, match_id uuid, action text, arg jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare m public.dm_matches;me public.students;them public.students; qs jsonb; pool jsonb;start_at timestamptz;ans jsonb;q jsonb;idx integer;sel integer;elapsed numeric;ra jsonb;rb jsonb;result jsonb;v jsonb;day text;n integer;mul numeric;gold integer;xp integer;payout jsonb;
begin
 if action='create' then
  select * into me from public.students where id=actor and status='approved';select * into them from public.students where id=(arg->>'target')::uuid and status='approved';
  if me.id is null or them.id is null or me.id=them.id then raise exception 'Geçersiz rakip.';end if;
  perform pg_advisory_xact_lock(hashtextextended(least(me.id::text,them.id::text)||greatest(me.id::text,them.id::text),0));
  if public.dm_blocked(me.id,them.id) then raise exception 'Bu kişiyle iletişim kapalı.';end if;
  select count(*) into n from public.dm_matches where player_a=actor and created_at>now()-interval '24 hours';if n>=10 and not dm_private.energy_v2_enabled(actor) then raise exception 'Bugünkü 10 karşılaşma hakkını kullandın.';end if;
  if arg->>'game'='rota' then
   select jsonb_agg(jsonb_build_object('word',english,'answer',turkish)) into pool from (select distinct english,turkish from public.word_bank where active and class_no=least(me.class_no,them.class_no) and position(' ' in trim(english))>0 and length(turkish)<140 order by english limit 400) s;
  else
   select jsonb_agg(jsonb_build_object('word',english,'answer',turkish)) into pool from (select distinct english,turkish from public.word_bank where active and class_no=least(me.class_no,them.class_no) order by english limit 500) s;
  end if;
  if coalesce(jsonb_array_length(pool),0)<12 then raise exception 'Bu sınıfta 12 soruluk yeterli havuz yok.';end if;
  select jsonb_agg(p) into qs from (select p from (select distinct on (x->>'word') x p from jsonb_array_elements(pool) x order by x->>'word') u order by random() limit 12) picked;
  if jsonb_array_length(qs)<>12 then raise exception '12 farklı soru gerekiyor.';end if;
  select jsonb_agg(jsonb_set(x,'{choices}',(select jsonb_agg(txt order by random()) from (select x->>'answer' txt union all select txt from (select txt from (select distinct y->>'answer' txt from jsonb_array_elements(pool) y where y->>'answer'<>x->>'answer') d order by random() limit 5) wrong) opts))) into qs from jsonb_array_elements(qs) x;
  select jsonb_agg(x||jsonb_build_object('puanSurum',3)) into qs from jsonb_array_elements(qs) x;
  insert into public.dm_matches(player_a,player_b,game,mode,class_no,questions) values(actor,them.id,arg->>'game',arg->>'mode',least(me.class_no,them.class_no),qs) returning * into m;
  insert into public.notifications(recipient_student_id,sender_student_id,type,message,payload) values(them.id,actor,'oyunDavet',case when m.mode='live' then 'Aynı anda oynayalım: ' else '24 saatlik karşılaşma: ' end||case when m.game='ucus' then 'Kelime Uçuşu 🪽' else 'Cümle Rotası 🧩' end,jsonb_build_object('matchId',m.id));
 else
  select * into m from public.dm_matches where id=match_id and actor in(player_a,player_b) for update;
  if m.id is null then raise exception 'Karşılaşma bulunamadı.';end if;
 end if;
 if m.ranking_only then return public.dm_teacher_match_action(actor,m.id,action,arg);end if;
 if m.status in ('cancelled','expired') then return jsonb_build_object('ok',true,'id',m.id,'status',m.status);end if;
 if public.dm_blocked(m.player_a,m.player_b) then update public.dm_matches set status='cancelled' where id=m.id;return jsonb_build_object('ok',true,'id',m.id,'status','cancelled');end if;
 if m.expires_at<now() and m.status<>'finished' then update public.dm_matches set status='expired' where id=m.id;return jsonb_build_object('ok',true,'id',m.id,'status','expired');end if;
 if action='ready' and m.status<>'finished' then
  if actor=m.player_a then m.ready_a:=true;else m.ready_b:=true;end if;
  if m.mode='live' and m.ready_a and m.ready_b and m.start_a is null then
   perform 1 from public.students where id in(m.player_a,m.player_b) order by id for update;
   perform dm_private.energy_v2_match_charge(m.player_a,m.id);perform dm_private.energy_v2_match_charge(m.player_b,m.id);
   m.start_a:=now()+interval '5 seconds';m.start_b:=m.start_a;m.status:='playing';
  elsif m.mode='async' then
   if actor=m.player_a and m.start_a is null then perform dm_private.energy_v2_match_charge(actor,m.id);m.start_a:=now()+interval '3 seconds';elsif actor=m.player_b and m.start_b is null then perform dm_private.energy_v2_match_charge(actor,m.id);m.start_b:=now()+interval '3 seconds';end if;m.status:='playing';
  end if;
 end if;
 start_at:=case when actor=m.player_a then m.start_a else m.start_b end;
 ans:=case when actor=m.player_a then m.answers_a else m.answers_b end;
 elapsed:=case when start_at is null then -999 else extract(epoch from now()-start_at) end;idx:=floor(elapsed/12);
 if action='answer' then
  if idx<0 or idx>=jsonb_array_length(m.questions) or (arg->>'index')::integer<>idx or ans ? idx::text then raise exception 'Bu sorunun süresi doldu veya cevaplandı.';end if;
  q:=m.questions->idx;sel:=(arg->>'choice')::integer;
  if sel<0 or sel>=jsonb_array_length(q->'choices') then raise exception 'Geçersiz cevap.';end if;
  ans:=jsonb_set(ans,array[idx::text],jsonb_build_object('answer',q->'choices'->>sel,'ms',floor((elapsed-idx*12)*1000)));
  if actor=m.player_a then m.answers_a:=ans;else m.answers_b:=ans;end if;
 end if;
 if m.start_a is not null and now()>=m.start_a+make_interval(secs=>12*jsonb_array_length(m.questions)) and m.result_a is null then m.result_a:=public.dm_round_score(m.answers_a,m.questions);end if;
 if m.start_b is not null and now()>=m.start_b+make_interval(secs=>12*jsonb_array_length(m.questions)) and m.result_b is null then m.result_b:=public.dm_round_score(m.answers_b,m.questions);end if;
 -- Persist each player's ordinary game reward once; replay and polling cannot award twice.
 for n in 0..1 loop
  result:=case when n=0 then m.result_a else m.result_b end;
  if result is not null and not (result ? 'reward') then
   insert into public.extra_data(student_id,key_name,value) values(case when n=0 then m.player_a else m.player_b end,'yo','{}') on conflict(student_id,key_name) do nothing;
   select value into v from public.extra_data where student_id=case when n=0 then m.player_a else m.player_b end and key_name='yo' for update;
   if jsonb_typeof(v)='string' then v:=(v#>>'{}')::jsonb;end if;
   day:=(now() at time zone 'Europe/Istanbul')::date::text;
   idx:=case when v#>>'{oyunGun,t}'=day then coalesce((v#>>'{oyunGun,n}')::integer,0)+1 else 1 end;mul:=case when idx<=3 then 2 when idx>12 then .5 else 1 end;
   payout:=public.dm_ranked_game_reward(m.game,
    case when coalesce((result->>'dogru')::int,0)=0 then 0
     when result->>'puanSurum'='3' then (result->>'xp')::numeric
     else case (result->>'yildiz')::integer when 3 then 50 when 2 then 35 else 20 end end,
    case when coalesce((result->>'dogru')::int,0)=0 then 0 else case (result->>'yildiz')::integer when 3 then 10 when 2 then 7 else 4 end end,mul);
   xp:=(payout->>'xp')::int;gold:=(payout->>'gold')::int;
   v:=jsonb_set(v,'{altin}',to_jsonb(coalesce((v->>'altin')::numeric,0)+gold));v:=jsonb_set(v,'{xp}',to_jsonb(coalesce((v->>'xp')::numeric,0)+xp));
   v:=jsonb_set(v,'{xpGun}',jsonb_build_object('tarih',day,'xp',case when v#>>'{xpGun,tarih}'=day then coalesce((v#>>'{xpGun,xp}')::numeric,0)+xp else xp end));
   v:=jsonb_set(v,'{log}',jsonb_set(coalesce(v->'log','{}'),array[day],to_jsonb(coalesce((v->'log'->>day)::numeric,0)+xp)));
   v:=jsonb_set(v,'{oyunGun}',jsonb_build_object('t',day,'n',idx));v:=jsonb_set(v,'{guncelleme}',to_jsonb(floor(extract(epoch from clock_timestamp())*1000)));
   if v ? 'lig' then v:=jsonb_set(v,'{lig,xp}',to_jsonb(coalesce((v#>>'{lig,xp}')::numeric,0)+xp));end if;
   update public.extra_data set value=v,updated_at=now() where student_id=case when n=0 then m.player_a else m.player_b end and key_name='yo';
   insert into public.game_scores(game_key,student_id,student_name,class_no,score,correct_count,wrong_count,duration_seconds,played_on,extra) select m.game,id,username,m.class_no,(result->>'puan')::numeric,(result->>'dogru')::integer,(result->>'yanlis')::integer,ceil((result->>'sure')::numeric),current_date,jsonb_build_object('v',coalesce((result->>'puanSurum')::integer,2),'matchId',m.id) from public.students where id=case when n=0 then m.player_a else m.player_b end;
   result:=result||jsonb_build_object('reward',jsonb_build_object('gold',gold,'xp',xp));if n=0 then m.result_a:=result;else m.result_b:=result;end if;
  end if;
 end loop;
 if m.result_a is not null and m.result_b is not null then m.status:='finished';end if;
 update public.dm_matches set ready_a=m.ready_a,ready_b=m.ready_b,start_a=m.start_a,start_b=m.start_b,status=m.status,answers_a=m.answers_a,answers_b=m.answers_b,result_a=m.result_a,result_b=m.result_b where id=m.id;
 idx:=floor(elapsed/12);q:=case when idx between 0 and jsonb_array_length(m.questions)-1 then m.questions->idx else null end;
 ra:=case when actor=m.player_a then m.result_a else m.result_b end;rb:=case when actor=m.player_a then m.result_b else m.result_a end;
 return jsonb_build_object('ok',true,'id',m.id,'game',m.game,'mode',m.mode,'status',m.status,'serverNow',now(),'start',start_at,'ready',case when actor=m.player_a then m.ready_a else m.ready_b end,'opponentReady',case when actor=m.player_a then m.ready_b else m.ready_a end,'index',idx,'total',jsonb_array_length(m.questions),'seconds',greatest(0,ceil(12-mod(greatest(elapsed,0),12))),'question',case when q is null then null else q-'answer' end,'answered',ans ? idx::text,'feedback',case when ans ? idx::text then q->>'answer' else null end,'myScore',(case when m.questions->0->>'puanSurum'='3' then public.dm_round_score_v3(ans,m.questions,false) else public.dm_round_score(ans,m.questions) end)->'puan','myResult',ra,'opponentResult',rb,'opponent',(select username from public.students where id=case when actor=m.player_a then m.player_b else m.player_a end));
end $function$;