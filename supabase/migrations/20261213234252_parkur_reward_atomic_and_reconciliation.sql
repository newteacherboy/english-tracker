-- Preserve the existing first-clear and fair tiers; write the final XP once.
CREATE OR REPLACE FUNCTION public.dm_game_reward_claim(actor uuid, run_key text, game text, class_id integer, unit_ids integer[], correct integer, wrong integer, seconds numeric, first_clear boolean DEFAULT false, stars integer DEFAULT 1, boost integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare v jsonb; previous public.dm_game_reward_runs; t timestamptz; n int; x int:=0;g int:=0;speed int;daily numeric;fac int;ver bigint;day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');reason text:='awarded';deadline timestamptz; payout jsonb; enrolled_grade integer;
begin
 if game is null or class_id is null or unit_ids is null or correct is null or wrong is null or seconds is null or run_key is null or length(run_key) not between 8 and 100 or game not in ('ky','jp','bosluk','hafiza','yagmur','asmaca','kelimebul','eslestirme','tren','dikte','cumle','harfbahcesi','canavar','kule','fener','kp','ba') or class_id not between 0 and 12 or cardinality(unit_ids) not between 1 and 20 or exists(select 1 from unnest(unit_ids) u where u is null or u not between 0 and (case when game='ba' then 309999 else 100 end)) or correct not between 0 and (case when game='ba' then 32 else 12 end) or wrong not between 0 and 10000 or seconds<=0 or seconds>86400 then raise exception 'Geçersiz oyun sonucu';end if;
 -- Convert cached unit-scoped parkur claims to the first section only.
 if game='ba' and unit_ids[1]<1000 then unit_ids:=array[200000+class_id*10000+unit_ids[1]*100+1];end if;
 select class_no into enrolled_grade from public.students where id=actor for update;
 select value into v from public.extra_data where student_id=actor and key_name='yo' for update;if v is null then raise exception 'Öğrenci verisi gerekli';end if;
 select * into previous from public.dm_game_reward_runs where student_id=actor and run_id=run_key;
 if found then return jsonb_build_object('ok',true,'duplicate',true,'xp',previous.xp,'gold',previous.gold,'reason','duplicate','yo',v);end if;
 -- Parkur (ba): her yeni durak bağımsızdır; günlük/24 saat sınırı uygulanmaz.
 -- Sadece ilk başarılı tamamlama ödüllüdür. Aynı durak bir daha XP/altın vermez.
 if game='ba' then
  if correct<7 then reason:='no_correct';
  elsif exists(
    select 1 from public.dm_game_reward_runs
    where student_id=actor and game_key='ba' and class_no=class_id
      and (units&&unit_ids or (unit_ids[1]%100 between 51 and 99 and units @> array[(unit_ids[1]/100)*100+(unit_ids[1]%100-51)/3+1])) and xp>0
  ) then reason:='already_completed';
  else
   -- Parkur stop maximum stays 192 XP / 40 gold.
   speed:=round(12000/(120+seconds));
   x:=least(192,round(192*least(1,correct::numeric/12)*(0.7+0.3*least(1,speed::numeric/100))));
   g:=case when x<=0 then 0 else least(40,round(40*least(1,correct::numeric/12)*(0.7+0.3*least(1,speed::numeric/100)))) end;
  end if;
 else
  -- Every completed solo run may earn rewards; duplicate run IDs remain idempotent.
  -- Game-specific ceilings are below the route reward, including daily/paid boosts.
  if correct=0 then reason:='no_correct';else
   select count(*)+1 into n from public.dm_game_reward_runs where student_id=actor and game_key<>'ba' and game_key not like 'konu:%' and xp>0 and to_char(created_at at time zone 'Europe/Istanbul','YYYY-MM-DD')=day;
   daily:=case when n<=3 then 2 when n>12 then .5 else 1 end;
   fac:=case when public.dm_student_level(coalesce((v->>'totalXp')::numeric,0))>=15 and boost in (2,3) then 2 else 1 end;
   speed:=round(correct*600/(1+seconds/correct));
   payout:=public.dm_ranked_game_reward(game,
    greatest(0,correct*6+floor(speed/100.0)-wrong*3),
    (array[4,7,10])[case when correct::numeric/(correct+wrong)>=.8 then 3 when correct::numeric/(correct+wrong)>=.5 then 2 else 1 end],daily,fac,
    case when public.dm_student_level(coalesce((v->>'totalXp')::numeric,0))>=15 and boost in (2,4) then 2 else 1 end);
   if game<>'kp' then payout:=public.dm_school_game_reward(payout,enrolled_grade,class_id);end if;
   x:=(payout->>'xp')::int;g:=(payout->>'gold')::int;
  end if;
 end if;
 -- Apply the server-verified fair tier before updating the wallet or inserting the receipt.
 if game='ba' and current_setting('diji.parkur_fair_percent',true) in ('30','60','80','100') then
  x:=x-floor(x*(100-current_setting('diji.parkur_fair_percent',true)::int)/100.0)::int;
  g:=g-floor(g*(100-current_setting('diji.parkur_fair_percent',true)::int)/100.0)::int;
 end if;
 if game='ba' and correct>=7 then
  insert into public.level_completions(student_id,mode,class_no,unit_no,level_no)
  values(actor,'buyu',0,0,unit_ids[1])
  on conflict(student_id,mode,class_no,unit_no,level_no) do nothing;
 end if;
 insert into public.dm_game_reward_runs values(actor,run_key,game,class_id,unit_ids,x,g,now());
 if x>0 or g>0 then
  ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1);
  v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+x,'altin',coalesce((v->>'altin')::numeric,0)+g,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
  v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+x));
  v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+x));
  update public.extra_data set value=v,updated_at=now() where student_id=actor and key_name='yo';update public.students set gold=(v->>'altin')::numeric where id=actor;
  select value into v from public.extra_data where student_id=actor and key_name='yo';
 end if;
 return jsonb_build_object('ok',true,'xp',x,'gold',g,'reason',reason,'nextRewardAt',deadline,'yo',v);
end $function$;
CREATE OR REPLACE FUNCTION public.dm_parkur_fair_claim(actor uuid, run_key text, class_id integer, stop_no integer, seconds numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare v jsonb; reward jsonb; previous public.dm_game_reward_runs; st public.students;
 rec public.dm_parkur_recovery_runs;
 answered_count int; correct_count int; percentage int:=0;
 raw_x int;raw_g int; adj_x int;adj_g int;ver bigint;
 options text[]; meanings text[]; words_count int; i int; n int; a int; b int; c int;
 deck jsonb:='[]'::jsonb;
 day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
begin
 if actor is null or run_key !~ '^[a-zA-Z0-9_-]{16,100}$'
 or class_id not between 0 and 12 or stop_no not between 200000 and 309999
 or (stop_no-200000)/10000<>class_id or mod(stop_no-200000,100) not between 1 and 99
 or seconds is null or seconds<=0 or seconds>86400 then
 raise exception 'Geçersiz parkur ödül isteği';end if;
 perform 1 from public.students where id=actor for update;
 select * into previous from public.dm_game_reward_runs
 where student_id=actor and run_id=run_key for update;
 if found then
  select value into v from public.extra_data where student_id=actor and key_name='yo';
  return jsonb_build_object('ok',true,'duplicate',true,'xp',previous.xp,'gold',previous.gold,
    'reason','duplicate','yo',v);
 end if;
 select count(*) filter(where answered),count(*) filter(where answered and correct)
 into answered_count,correct_count from public.dm_parkur_question_ledger
 where student_id=actor and run_id=run_key and question_no between 1 and 12;
 if answered_count<>12 then
  return jsonb_build_object('ok',true,'reason','incomplete','xp',0,'gold',0,
   'answered',answered_count,'required',12);
 end if;
 select * into rec from public.dm_parkur_recovery_runs where student_id=actor and run_id=run_key for update;
 if rec.student_id is not null and (rec.stop_no<>stop_no or rec.class_no<>class_id)
 then raise exception 'Pekiştirme kaydı uyuşmuyor';end if;
 if correct_count<8 and not coalesce(rec.completed,false) then
  if rec.student_id is null then
   select array_agg(w.english order by w.english),array_agg(w.turkish order by w.english)
   into options,meanings from (
     select distinct on (lower(trim(english))) trim(english) english, trim(turkish) turkish
     from public.word_bank where class_no=class_id
       and unit_no=mod(stop_no-200000,10000)/100
       and active and nullif(trim(english),'') is not null and nullif(trim(turkish),'') is not null
     order by lower(trim(english)),trim(english),trim(turkish)
   ) w;
   words_count:=coalesce(cardinality(options),0);
   if words_count<3 then
    select array_agg(w.english order by w.english),array_agg(w.turkish order by w.english)
    into options,meanings from (
     select distinct on (lower(trim(english))) trim(english) english,trim(turkish) turkish
     from public.word_bank where class_no=class_id and active
     and nullif(trim(english),'') is not null and nullif(trim(turkish),'') is not null
     order by lower(trim(english)),trim(english),trim(turkish)
    ) w;
    words_count:=coalesce(cardinality(options),0);
   end if;
   if words_count<3 then return jsonb_build_object('ok',true,'reason','practice_unavailable',
      'xp',0,'gold',0,'mesaj','Bu ünite için pekiştirme içeriği hazırlanıyor.');end if;
   -- Stable but run-specific rotation; answers never leave the protected table.
   n:=mod(abs(hashtext(run_key)::bigint),words_count)::int;
   for i in 0..2 loop
    a:=1+mod(n+i,words_count);
    b:=1+mod(n+i+1,words_count);
    c:=1+mod(n+i+2,words_count);
    deck:=deck||jsonb_build_array(jsonb_build_object(
       'prompt',meanings[a],'answer',options[a],
       'options',case mod(i,3) when 0 then to_jsonb(array[options[b],options[a],options[c]])
         when 1 then to_jsonb(array[options[c],options[b],options[a]])
         else to_jsonb(array[options[a],options[c],options[b]]) end));
   end loop;
   insert into public.dm_parkur_recovery_runs(student_id,run_id,stop_no,class_no,deck)
   values(actor,run_key,stop_no,class_id,deck)
   on conflict(student_id,run_id) do nothing;
   select * into rec from public.dm_parkur_recovery_runs
   where student_id=actor and run_id=run_key for update;
  end if;
 end if;
 if correct_count<8 and not rec.completed then
  return jsonb_build_object('ok',true,'reason','needs_recovery','xp',0,'gold',0,
    'firstCorrect',correct_count,'total',12,
    'recovery',public.dm_parkur_recovery_view(rec.deck,rec.step));
 end if;
 percentage:=case when correct_count>=12 then 100 when correct_count>=10 then 80
   when correct_count>=8 then 60 else 30 end;
 -- One transaction, one final credit. No temporary full XP balance and no later subtraction.
 perform set_config('diji.parkur_fair_percent',percentage::text,true);
 reward:=public.dm_game_reward_claim(actor,run_key,'ba',class_id,array[stop_no],
   12,0,seconds,true,case percentage when 100 then 3 when 80 then 2 else 1 end,1);
 perform set_config('diji.parkur_fair_percent','',true);
 return reward||jsonb_build_object('firstCorrect',correct_count,'total',12,'fairPercent',percentage,
   'fairTier',case percentage when 100 then 'perfect' when 80 then 'high' when 60 then 'pass' else 'recovery' end);
end; $function$;

-- Recover completed, verified runs even if the browser never sends its final claim.
-- The same idempotent reward engine prevents duplicate payouts and skips pending recovery.
create or replace function dm_private.reconcile_parkur_rewards()
returns jsonb language plpgsql set search_path = '' as $fn$
declare candidate record; result jsonb; n int:=0; xp int:=0; gold int:=0; skipped int:=0; errors int:=0;
begin
 if not pg_try_advisory_xact_lock(hashtextextended('dm_private.reconcile_parkur_rewards',91)) then
  return jsonb_build_object('busy',true);
 end if;
 for candidate in
  select v.student_id,v.run_id,v.class_no,v.stop_no,v.created_at,max(l.created_at) as completed_at
  from public.dm_verified_runs v
  join public.students s on s.id=v.student_id and s.role='student' and s.status='approved'
  join public.dm_parkur_question_ledger l on l.student_id=v.student_id and l.run_id=v.run_id
  left join public.dm_game_reward_runs r on r.student_id=v.student_id and r.run_id=v.run_id
  left join public.dm_parkur_recovery_runs p on p.student_id=v.student_id and p.run_id=v.run_id
  where v.game='ba' and not v.ranking_only and r.run_id is null
    and v.created_at>now()-interval '3 days'
    and v.deck->0->>'schoolVersion'='9'
    and not exists(select 1 from public.teacher_portal_guests g where g.student_id=v.student_id)
    and (select count(*) from jsonb_each(v.answers) a where a.value->>'complete'='true')=12
  group by v.student_id,v.run_id,v.class_no,v.stop_no,v.created_at,p.completed
  having count(*) filter(where l.answered and l.question_no between 1 and 12)=12
    and (count(*) filter(where l.answered and l.correct and l.question_no between 1 and 12)>=8 or coalesce(p.completed,false))
    and max(l.created_at)<now()-interval '5 minutes'
  order by max(l.created_at),v.run_id
  limit 100
 loop
  begin
   result:=public.dm_parkur_fair_claim(candidate.student_id,candidate.run_id,candidate.class_no,candidate.stop_no,
     greatest(1,least(86400,extract(epoch from candidate.completed_at-candidate.created_at))));
   if result->>'reason'='awarded' and coalesce((result->>'xp')::int,0)>0 then
    -- Preserve the verified activity's original league week rather than moving old XP into a new competition.
    update public.dm_game_reward_runs r set created_at=candidate.completed_at
     where r.student_id=candidate.student_id and r.run_id=candidate.run_id;
    n:=n+1;xp:=xp+(result->>'xp')::int;gold:=gold+(result->>'gold')::int;
   else skipped:=skipped+1; end if;
  exception when others then errors:=errors+1; raise warning 'parkur reward reconciliation failed: %',sqlerrm;
  end;
 end loop;
 return jsonb_build_object('awarded',n,'xp',xp,'gold',gold,'skipped',skipped,'errors',errors);
end;
$fn$;
revoke all on function dm_private.reconcile_parkur_rewards() from public,anon,authenticated;
grant execute on function dm_private.reconcile_parkur_rewards() to service_role;
select cron.schedule('dm_parkur_reward_reconciliation','*/5 * * * *',$job$select dm_private.reconcile_parkur_rewards();$job$);
