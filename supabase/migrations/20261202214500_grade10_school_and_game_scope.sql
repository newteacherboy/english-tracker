-- Grade 10 school progression and game scopes. Existing functions retain their grants.
ALTER TABLE public.dm_live_duels DROP CONSTRAINT dm_live_duels_grade_check,
 ADD CONSTRAINT dm_live_duels_grade_check CHECK (grade BETWEEN 1 AND 10);
ALTER TABLE public.dm_rally_runs DROP CONSTRAINT dm_rally_runs_class_no_check,
 ADD CONSTRAINT dm_rally_runs_class_no_check CHECK (class_no BETWEEN 1 AND 10);

CREATE OR REPLACE FUNCTION dm_private.duel_questions(g integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare en text[]; tr text[]; ph_en text[]; n int; q jsonb:='[]'::jsonb; pick jsonb; tf boolean;
 words text[]; idx int; target text; sentence text; i int; used_blank int:=0; slot int; cand int[]; base int; lim int;
begin
 g:=greatest(1,least(10,coalesce(g,5)));
 select array_agg(x.en),array_agg(x.tr) into en,tr from (
  select b.en,b.tr from (
   select distinct on (lower(a.tr)) a.en,a.tr from (
    select distinct on (lower(trim(w.english))) trim(w.english) en,trim(w.turkish) tr
    from public.word_bank w where w.active and w.class_no between greatest(1,g-1) and g
     and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$' and nullif(trim(w.turkish),'') is not null and length(trim(w.turkish))<=28
    order by lower(trim(w.english)),w.id) a
   order by lower(a.tr),a.en) b
  order by random() limit 44) x;
 if coalesce(cardinality(en),0)<40 then
  select array_agg(x.en),array_agg(x.tr) into en,tr from (
   select b.en,b.tr from (
    select distinct on (lower(a.tr)) a.en,a.tr from (
     select distinct on (lower(trim(w.english))) trim(w.english) en,trim(w.turkish) tr
     from public.word_bank w where w.active and w.class_no between greatest(1,g-2) and least(case when g=10 then 10 else 9 end,g+1)
      and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$' and nullif(trim(w.turkish),'') is not null and length(trim(w.turkish))<=28
     order by lower(trim(w.english)),w.id) a
    order by lower(a.tr),a.en) b
   order by random() limit 44) x;
 end if;
 if coalesce(cardinality(en),0)<40 then
  select array_agg(x.en),array_agg(x.tr) into en,tr from (
   select b.en,b.tr from (
    select distinct on (lower(a.tr)) a.en,a.tr from (
     select distinct on (lower(trim(w.english))) trim(w.english) en,trim(w.turkish) tr
     from public.word_bank w where w.active and w.class_no between 1 and greatest(9,g)
      and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$' and nullif(trim(w.turkish),'') is not null and length(trim(w.turkish))<=28
     order by lower(trim(w.english)),w.id) a
    order by lower(a.tr),a.en) b
   order by random() limit 44) x;
 end if;
 n:=coalesce(cardinality(en),0);
 if n<40 then raise exception 'Düello için yeterli kelime yok.'; end if;
 select array_agg(x.e) into ph_en from (
  select trim(w.english) e from public.word_bank w where w.active
   and w.class_no between greatest(1,g-1) and greatest(2,g)
   and array_length(regexp_split_to_array(trim(w.english),'\s+'),1) between 3 and 9
   and trim(w.english) ~ '[A-Za-z]{3,}' and trim(w.english) !~ '(\.\.|…)'
  order by random() limit 10) x;

 -- Kelime indeksleri soru başına ayrıdır, çakışmaz (en fazla 36 kelime kullanılır).
 for slot in 1..10 loop
  if slot in (1,6) then -- Anlamı ne?
   base:=case slot when 1 then 1 else 19 end;
   pick:=dm_private.duel_pick(tr[base],array[tr[base+1],tr[base+2],tr[base+3]]);
   q:=q||(jsonb_build_object('t','meaning','p',en[base],'lim',10)||pick);
  elsif slot in (2,7) then -- İngilizcesi ne?
   base:=case slot when 2 then 5 else 23 end;
   pick:=dm_private.duel_pick(en[base],array[en[base+1],en[base+2],en[base+3]]);
   q:=q||(jsonb_build_object('t','reverse','p',tr[base],'lim',10)||pick);
  elsif slot in (4,8) then -- Doğru mu yanlış mı?
   base:=case slot when 4 then 13 else 27 end;
   tf:=random()<.5;
   q:=q||jsonb_build_object('t','tf','p',en[base]||' = '||case when tf then tr[base] else tr[base+1] end,'o',jsonb_build_array('Doğru','Yanlış'),'a',case when tf then 0 else 1 end,'lim',6);
  elsif slot=5 then -- Doğru eşi bul
   pick:=dm_private.duel_pick(en[15]||' = '||tr[15],array[en[16]||' = '||tr[17],en[17]||' = '||tr[18],en[18]||' = '||tr[16]]);
   q:=q||(jsonb_build_object('t','pair','p','Hangisi doğru eşleşme?','lim',10)||pick);
  else -- 3, 9: boşluk; 10: final (cümle yoksa anlam sorusu)
   base:=case slot when 3 then 9 when 9 then 29 else 33 end;
   lim:=case when slot=10 then 12 else 10 end;
   sentence:=null;target:=null;
   for i in 1..coalesce(cardinality(ph_en),0) loop
    if i<=used_blank then continue; end if;
    words:=regexp_split_to_array(ph_en[i],'\s+');
    select array_agg(k) into cand from generate_subscripts(words,1) k
     where regexp_replace(words[k],'[^A-Za-z'']','','g') ~ '^[A-Za-z]{3,}$';
    if coalesce(cardinality(cand),0)=0 then continue; end if;
    idx:=cand[1+floor(random()*cardinality(cand))::int];
    target:=regexp_replace(words[idx],'[^A-Za-z'']','','g');
    if exists(select 1 from unnest(array[en[base],en[base+1],en[base+2]]) d where lower(d)=lower(target)) then continue; end if;
    words[idx]:=regexp_replace(words[idx],'[A-Za-z'']+','___');
    sentence:=array_to_string(words,' ');
    used_blank:=i;
    exit;
   end loop;
   if sentence is null then
    pick:=dm_private.duel_pick(tr[base],array[tr[base+1],tr[base+2],tr[base+3]]);
    q:=q||(jsonb_build_object('t',case when slot=10 then 'final' else 'meaning' end,'p',en[base],'lim',lim,'ask','meaning')||pick);
   else
    pick:=dm_private.duel_pick(lower(target),array[lower(en[base]),lower(en[base+1]),lower(en[base+2])]);
    q:=q||(jsonb_build_object('t',case when slot=10 then 'final' else 'blank' end,'p',sentence,'lim',12,'ask','blank')||pick);
   end if;
  end if;
 end loop;
 return q;
end $function$;

CREATE OR REPLACE FUNCTION dm_private.progress_wb_refresh()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 perform pg_advisory_xact_lock(hashtext('dm_progress_wb_cache'));
 delete from dm_private.progress_wb_units where true;
 insert into dm_private.progress_wb_units(class_no,unit_no,parts)
  select class_no,unit_no,ceil(count(distinct lower(btrim(english)))/(case when class_no in (9,10) then 5.0 else 4.0 end))::int from public.word_bank where active and class_no is not null and unit_no is not null group by class_no,unit_no;
 delete from dm_private.progress_wb_groups where true;
 insert into dm_private.progress_wb_groups(grp,group_stops)
  select b,(select coalesce(jsonb_agg(stop_no order by class_no, mixed, unit_no, part),'[]') from (
   select w.class_no,w.unit_no,part,part>ceil(w.word_count/(case when w.class_no in (9,10) then 5.0 else 4.0 end))::int mixed,200000+w.class_no*10000+w.unit_no*100+50+part stop_no from (
    select class_no,unit_no,count(distinct lower(btrim(english))) word_count
    from public.word_bank where active and (class_no between b*2+1 and b*2+2 or (b=3 and class_no in (9,10))) and unit_no>0 and btrim(coalesce(english,''))<>'' and btrim(coalesce(turkish,''))<>'' group by class_no,unit_no
   ) w cross join lateral generate_series(1,ceil(w.word_count/(case when w.class_no in (9,10) then 5.0 else 4.0 end))::int * case when w.class_no in (1,3,7,8) then 2 else 1 end) part
    where not (w.class_no<9 and w.word_count>1 and w.word_count%4=1 and part=ceil(w.word_count/(case when w.class_no in (9,10) then 5.0 else 4.0 end))::int)
  ) sections) from generate_series(0,3) b;

end $function$;

CREATE OR REPLACE FUNCTION dm_private.race_course(h students, g students)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 with grades as (
   select greatest(1,least(10,coalesce(h.selected_class,h.class_no,5))) a,
          greatest(1,least(10,coalesce(g.selected_class,g.class_no,h.selected_class,h.class_no,5))) b
 ), recent as (
   select distinct (e->>'wordId') as id from (
     (select course from public.dm_word_races where host_id in (h.id,g.id) and course is not null order by created_at desc limit 6)
     union all
     (select course from public.dm_word_races where guest_id in (h.id,g.id) and course is not null order by start_at desc limit 6)
   ) matches cross join lateral jsonb_array_elements(matches.course) e where e ? 'wordId'
 ), pool as (
   select w.id::text id, trim(w.english) en, trim(w.turkish) tr,
     case when w.class_no between greatest(1,least(a,b)-1) and greatest(a,b) then 0
          else least(abs(w.class_no-a),abs(w.class_no-b)) end band
   from public.word_bank w cross join grades
   where w.active and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$'
     and length(trim(w.turkish)) between 1 and 28 and w.class_no between 1 and 10
 ), unique_en as (
   select distinct on (lower(en)) * from pool order by lower(en),band,id
 ), unique_tr as (
   select distinct on (lower(tr)) * from unique_en order by lower(tr),band,id
 ), chosen as (
   select u.* from unique_tr u left join recent r using(id) order by band,(r.id is not null),random() limit 18
 ), shuffled as (
   select *, (row_number() over (order by random())-1)::int slot from chosen
 ), word_slots as (
   select *, 2800+slot*2410 ms, floor(random()*3)::int lane from shuffled
 ), events as (
   select ms,jsonb_build_object('ms',ms,'k','word','lane',lane,'en',en,'tr',tr,'right',true,'wordId',id) e from word_slots
   union all
   select q.ms-1010,jsonb_build_object('ms',q.ms-1010,'k','word','lane',floor(random()*3)::int,
     'en',w.en,'tr',q.tr,'right',false)
   from word_slots q cross join lateral (select en from unique_tr where id<>q.id and lower(tr)<>lower(q.tr) and band=q.band order by random() limit 1) w
   where q.slot>0 and random()<.52
   union all
   select ms,jsonb_build_object('ms',ms,'k','barrier','lane',floor(random()*3)::int) from
     (select 4050+i*2300-29*i*i ms from generate_series(0,19) i) obstacles
     where not exists (select 1 from word_slots q where abs(q.ms-obstacles.ms)<375)
   union all
   select ms,jsonb_build_object('ms',ms,'k',case when random()<.58 then 'nitro' else 'shield' end,'lane',floor(random()*3)::int)
     from generate_series(6950,42950,6000) ms
 )
 select jsonb_agg(e order by ms,e->>'k') from events where ms between 1 and 44999
$function$;

CREATE OR REPLACE FUNCTION dm_private.sapan_course()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare grade integer;
begin
 select greatest(1,least(10,coalesce(selected_class,class_no,5))) into grade from public.students where id=new.host_id;
 with recent as (
   select c->>'en' en from (
     select m.course from dm_private.sapan_matches m
     where m.host_id=new.host_id or m.guest_id=new.host_id
     order by m.created_at desc limit 6
   ) last_matches cross join lateral jsonb_array_elements(coalesce(last_matches.course,'[]')) c
 ), pool as (
   select distinct on (lower(trim(w.english)),lower(trim(w.turkish)))
     trim(w.english) en,trim(w.turkish) tr,
     abs(coalesce(w.class_no,grade)-grade) band
   from public.word_bank w where w.active
    and length(trim(w.english)) between 1 and 28 and length(trim(w.turkish)) between 1 and 28
   order by lower(trim(w.english)),lower(trim(w.turkish)),abs(coalesce(w.class_no,grade)-grade)
 ), picked as (
   select en,tr from pool order by exists(select 1 from recent r where lower(r.en)=lower(pool.en)),band,random() limit 24
 )
 select jsonb_agg(jsonb_build_object('en',en,'tr',tr) order by random()) into new.course from picked;
 return new;
end $function$;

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
 IF available<3 THEN RAISE EXCEPTION 'Oynamak için 3 enerji gerekli.'; END IF;
 result:=public.dm_verified_start(actor,run_key,game_code,cls,unit_ids,stop_id,tasks);
 UPDATE public.students SET energy=available-3,energy_updated_at=CASE WHEN available>=s.energy_max THEN now() ELSE coalesce(s.energy_updated_at,now())+ticks*interval '15 minutes' END WHERE id=actor;
 IF available>coalesce(s.energy,0) THEN INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,available-coalesce(s.energy,0),available,'dolum'); END IF;
 INSERT INTO public.energy_transactions(student_id,change_amount,balance_after,reason) VALUES(actor,-3,available-3,game_code||':'||run_key);
 RETURN result||jsonb_build_object('enerjiKalan',available-3,'enerjiMax',s.energy_max,'eklenen',-3);
END $function$;

CREATE OR REPLACE FUNCTION public.dm_bubble_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; p public.dm_bubble_progress; r public.dm_bubble_runs;
 prem boolean; available int; ticks int; questions jsonb; more boolean; size int;
begin
 select * into st from public.students where id=actor and status='approved' and role='student' for update;
 if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
 select * into r from public.dm_bubble_runs where student_id=actor and run_id=run_key;
 if not found then
  insert into public.dm_bubble_progress(student_id) values(actor) on conflict do nothing;
  select * into p from public.dm_bubble_progress where student_id=actor for update;
  if p.completed then raise exception 'Tüm baloncuk bölümlerini tamamladın.'; end if;
  prem:=public.dm_pwm_is_premium(actor);
  if not prem and p.free_used>=3 then raise exception 'Ücretsiz 3 oyun hakkın bitti.'; end if;
  available:=public.dm_pwm_energy(st);
  if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;
  size:=public.dm_bubble_size(p.level_no);
  with bank as materialized(
   select distinct on (lower(trim(english))) trim(english) en,trim(turkish) tr,class_no,unit_no
   from public.word_bank
   where active and class_no between 1 and 10 and length(trim(english)) between 2 and 28
     and length(trim(turkish)) between 2 and 42
   order by lower(trim(english)),class_no,unit_no
  ), page as (
   select * from bank order by class_no,unit_no,lower(en) limit (size+1) offset p.word_offset
  ), targets as (
   select * from page order by class_no,unit_no,lower(en) limit size
  ), choices as (
   select t.tr,t.en,array(
    select opt from (
     select t.en opt union all
     select d.en opt from (
      select min(en) en,bool_or(class_no=t.class_no) same_class
      from bank where lower(tr)<>lower(t.tr) and lower(en)<>lower(t.en)
      group by lower(en) order by same_class desc,random() limit 3
     ) d
    ) opts order by random()
   ) as options from targets t
  )
  select jsonb_agg(jsonb_build_object('tr',tr,'options',options,'answer',array_position(options,en)-1)),
    (select count(*)>size from page) into questions,more
   from choices where cardinality(options)=4;
  if questions is null or jsonb_array_length(questions)<1 then
   raise exception 'Bu bölüm için yeterli farklı kelime bulunamadı.';
  end if;
  ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
  update public.students set energy=available-5,
    energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
   where id=actor;
  insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
   values(actor,-5,available-5,'premium-bubble:'||run_key);
  if not prem then update public.dm_bubble_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
  insert into public.dm_bubble_runs(student_id,run_id,level_no,rounds,has_more)
   values(actor,run_key,p.level_no,questions,more) returning * into r;
 end if;
 return public.dm_bubble_status(actor)||jsonb_build_object('runId',run_key,'playedLevel',r.level_no,
 'result',r.result,'rounds',r.rounds,'hasMore',r.has_more);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_live_invite(p_token text, p_target text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; t public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 select * into t from public.students x where lower(trim(x.username))=lower(trim(coalesce(p_target,''))) limit 1;
 if t.id is null then return jsonb_build_object('ok',false,'message','Bu oyuncu bulunamadı.'); end if;
 if t.id=s.id then return jsonb_build_object('ok',false,'message','Kendinle düello yapamazsın.'); end if;
 perform 1 from public.students where id=s.id for update;
 update public.dm_live_duels set status='cancelled' where host_id=s.id and status='searching';
 rights:=dm_private.duel_rights(s.id);
 if not (rights->>'social')::boolean then return jsonb_build_object('ok',false,'message','Düellolar hesabında kapalı.'); end if;
 if public.dm_blocked(s.id,t.id) or not public.dm_social_allowed(t.id,'duels') then
  return jsonb_build_object('ok',false,'message','Bu oyuncuya şu an düello daveti gönderilemiyor.');
 end if;
 if (rights#>>'{live,remaining}')::int<=0 then
  return jsonb_build_object('ok',false,'paywall',true,'kind','live','message','Bugünkü ücretsiz Canlı Düello hakkını kullandın.')||rights;
 end if;
 lvl:=dm_private.duel_level(s.id);
 g:=greatest(1,least(10,coalesce(s.selected_class,s.class_no,5)));
 insert into public.dm_live_duels(kind,host_id,target_id,grade,host_name,host_level,questions)
 values('live',s.id,t.id,g,s.username,lvl,dm_private.duel_questions(g)) returning * into d;
 return dm_private.duel_view(d,s.id)||jsonb_build_object('broadcast',true,'level',lvl,'target',t.username);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_live_search(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id=s.id for update;
 update public.dm_live_duels set status='cancelled' where host_id=s.id and status='searching';
 rights:=dm_private.duel_rights(s.id);
 if (rights#>>'{live,remaining}')::int<=0 then
  return jsonb_build_object('ok',false,'paywall',true,'kind','live','message','Bugünkü ücretsiz Canlı Düello hakkını kullandın.')||rights;
 end if;
 lvl:=dm_private.duel_level(s.id);
 g:=greatest(1,least(10,coalesce(s.selected_class,s.class_no,5)));
 if (rights->>'social')::boolean then
  select * into d from public.dm_live_duels x
  where x.status='searching' and x.kind='live' and x.target_id is null and x.host_id<>s.id and x.created_at>now()-interval '15 seconds'
   and (x.hold_until is null or x.hold_until<=now())
   and not public.dm_blocked(x.host_id,s.id) and public.dm_social_allowed(x.host_id,'duels')
  order by x.created_at limit 1 for update skip locked;
  if d.id is not null then
   update public.dm_live_duels set status='matched',guest_id=s.id,guest_name=s.username,guest_level=lvl,matched_at=now(),
    hold_id=null,hold_name=null,hold_until=null,hold_ad=false
   where id=d.id returning * into d;
   return dm_private.duel_view(d,s.id,true)||jsonb_build_object('joined',true);
  end if;
 end if;
 insert into public.dm_live_duels(kind,host_id,grade,host_name,host_level,questions)
 values('live',s.id,g,s.username,lvl,dm_private.duel_questions(g)) returning * into d;
 return dm_private.duel_view(d,s.id)||jsonb_build_object('broadcast',(rights->>'social')::boolean,'level',lvl);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_papi_start(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; rights jsonb; d public.dm_live_duels; g int; qs jsonb;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id=s.id for update;
 rights:=dm_private.duel_rights(s.id);
 if (rights#>>'{papi,remaining}')::int<=0 then
  return jsonb_build_object('ok',false,'paywall',true,'kind','papi','message','Bugünkü 2 ücretsiz Papi düellonu kullandın.')||rights;
 end if;
 g:=greatest(1,least(10,coalesce(s.selected_class,s.class_no,5)));
 qs:=dm_private.duel_questions(g);
 insert into public.dm_live_duels(kind,status,host_id,vs_papi,grade,host_name,host_level,questions,papi_answers,matched_at)
 values('papi','matched',s.id,true,g,s.username,dm_private.duel_level(s.id),qs,dm_private.duel_papi_answers(qs),now()) returning * into d;
 return dm_private.duel_view(d,s.id,true);
end $function$;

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
 -- The old reward engine is called only after the 12-step gate has passed.
 -- Reuse its first-clear/duplicate rules, and discount the single ledger receipt.
 reward:=public.dm_game_reward_claim(actor,run_key,'ba',class_id,array[stop_no],
   12,0,seconds,true,case percentage when 100 then 3 when 80 then 2 else 1 end,1);
 if coalesce((reward->>'xp')::int,0)<=0 then
  return reward||jsonb_build_object('fairPercent',percentage,
   'firstCorrect',correct_count,'total',12);
 end if;
 raw_x:=(reward->>'xp')::int;raw_g:=(reward->>'gold')::int;
 adj_x:=floor(raw_x*(100-percentage)/100.0)::int;
 adj_g:=floor(raw_g*(100-percentage)/100.0)::int;
 select value into v from public.extra_data where student_id=actor and key_name='yo' for update;
 if v is null then raise exception 'Öğrenci ödül verisi bulunamadı';end if;
 if adj_x>0 or adj_g>0 then
  ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,
    coalesce((v->>'guncelleme')::bigint,0)+1);
  v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)-adj_x,
    'altin',coalesce((v->>'altin')::numeric,0)-adj_g,
    'guncelleme',ver,'dmRewardVersion',ver);
  if v#>>'{xpGun,tarih}'=day then
   v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(greatest(0,coalesce((v#>>'{xpGun,xp}')::numeric,0)-adj_x)));
  end if;
  v:=jsonb_set(v,array['log',day],to_jsonb(greatest(0,coalesce((v#>>array['log',day])::numeric,0)-adj_x)),true);
  update public.extra_data set value=v,updated_at=now() where student_id=actor and key_name='yo';
  update public.students set gold=(v->>'altin')::numeric where id=actor;
  update public.dm_game_reward_runs set xp=raw_x-adj_x,gold=raw_g-adj_g
   where student_id=actor and run_id=run_key;
 end if;
 return jsonb_build_object('ok',true,'xp',raw_x-adj_x,'gold',raw_g-adj_g,
   'reason','awarded','yo',v,'firstCorrect',correct_count,'total',12,'fairPercent',percentage,
   'fairTier',case percentage when 100 then 'perfect' when 80 then 'high' when 60 then 'pass' else 'recovery' end);
end; $function$;

CREATE OR REPLACE FUNCTION public.dm_parkur_fair_recover(actor uuid, run_key text, stop_no integer, expected_step integer, selected text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare rec public.dm_parkur_recovery_runs; good boolean;
begin
 if actor is null or run_key !~ '^[a-zA-Z0-9_-]{16,100}$'
 or stop_no not between 200000 and 309999 or expected_step not between 0 and 2
 or selected is null or length(selected)>200 then raise exception 'Geçersiz pekiştirme isteği';end if;
 perform 1 from public.students where id=actor for update;
 select * into rec from public.dm_parkur_recovery_runs where student_id=actor and run_id=run_key for update;
 if not found or rec.stop_no<>stop_no or rec.completed then
  return jsonb_build_object('ok',false,'mesaj','Pekiştirme açık değil');end if;
 if rec.step<>expected_step then
  return jsonb_build_object('ok',true,'stale',true,'correct',false,
    'recovery',public.dm_parkur_recovery_view(rec.deck,rec.step));end if;
 good:=lower(trim(selected))=lower(trim(rec.deck->rec.step->>'answer'));
 if good then
  update public.dm_parkur_recovery_runs set step=step+1,completed=(step=2)
   where student_id=actor and run_id=run_key returning * into rec;
 else
  update public.dm_parkur_recovery_runs set mistakes=mistakes+1
   where student_id=actor and run_id=run_key;
 end if;
 return jsonb_build_object('ok',true,'correct',good,'completed',rec.completed,
   'recovery',case when rec.completed then null else public.dm_parkur_recovery_view(rec.deck,rec.step) end);
end; $function$;

CREATE OR REPLACE FUNCTION public.dm_premium_route_levels(p_repeated_slot integer)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with bank as (
    select count(distinct (class_no, lower(trim(english)))) as words
    from public.word_bank
    where active and class_no between 1 and 10 and trim(english)<>'' and trim(turkish)<>''
  ), opening as (
    select n, sum(public.dm_cloud_level_size(n) - case when n>=2 then p_repeated_slot else 0 end)
      over(order by n) as covered
    from generate_series(1,7) as n
  )
  select greatest(1, coalesce(min(n) filter (where covered>=words),
    7 + ceil(greatest(0,words-max(covered))::numeric / (20-p_repeated_slot))::integer))
  from opening cross join bank group by words;
$function$;

CREATE OR REPLACE FUNCTION public.dm_progress_context(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v jsonb;
  l int;
  preserved_arr int[];
  done_arr int[];
  done jsonb;
  units jsonb := '[]';
  comp jsonb := '[]';
  group_stops jsonb;
  group_arr int[];
  b int;
  n int;
  cnt int;
  lessons jsonb;
  ready boolean;
  ch jsonb := '{}';
  cl int;
  cid text;
  feed boolean;
  claimed_chests text[];
  u0_arr int[];
begin
  select value into v from public.extra_data where student_id = actor and key_name = 'yo';
  v := coalesce(v, '{}');
  l := public.dm_student_level(coalesce((v->>'totalXp')::numeric, 0));

  select coalesce(array_agg(distinct stop_no order by stop_no), '{}'::int[])
    into preserved_arr
  from (
    select (x->>'stop')::int as stop_no
    from dm_private.parkur_xp_seed_for(actor) p
    cross join lateral jsonb_array_elements(p.completed_stops) x
    union
    select c.level_no
    from public.level_completions c
    where c.student_id = actor
      and c.mode = 'buyu'
      and (c.level_no between 1000 and 1999 or c.level_no between 210000 and 309999)
  ) preserved;

  done_arr := preserved_arr;

  for b in 0..3 loop
    select coalesce(g.group_stops, '[]'::jsonb) into group_stops
    from dm_private.progress_wb_groups g where g.grp = b;
    group_stops := coalesce(group_stops, '[]'::jsonb);

    select coalesce(array_agg((x.value)::text::int), '{}'::int[]) into group_arr
    from jsonb_array_elements(group_stops) x;

    if b = 0 then
      u0_arr := group_arr;
    end if;

    select coalesce(array_agg(distinct s order by s), '{}'::int[]) into done_arr
    from (
      select unnest(done_arr) as s
      union
      select gs as s
      from unnest(group_arr) as gs
      where gs<290000 and (
        ((gs/100)*100 + (((gs%100) - 51)/3) + 1) = any(preserved_arr)
        or (
          (gs % 100) between 51 and 53
          and (1000 + ((gs - 200000)/10000)*100 + ((gs - 200000)%10000)/100) = any(preserved_arr)
        )
      )
      and exists (
        select 1 from dm_private.progress_wb_units u
        where u.class_no = ((gs - 200000)/10000)
          and u.unit_no = ((gs - 200000)%10000)/100
          and ((gs % 100) - 50) <= u.parts
      )
    ) expanded;

    units := units || jsonb_build_array(group_stops);
    select count(*) into n from unnest(group_arr) gs where gs<290000;
    select count(*) into cnt from unnest(group_arr) gs where gs<290000 and gs = any(done_arr);
    comp := comp || jsonb_build_array(n > 0 and cnt = n);
  end loop;

  done := coalesce(to_jsonb(done_arr), '[]'::jsonb);
  feed := coalesce(array_length(u0_arr, 1), 0) >= 2
          and u0_arr[1] = any(done_arr)
          and u0_arr[2] = any(done_arr);

  with successes as materialized (
    select distinct upper(p.level) as level, p.category, p.topic_name
    from public.lesson_progress p
    where p.student_id = actor and p.test_success and upper(p.level) in ('A1','A2','B1')
  ), completion as (
    select upper(t.level) as level, bool_and(p.level is not null) as done
    from public.lesson_topics t
    left join successes p
      on p.level = upper(t.level) and p.category = t.category and p.topic_name = t.topic_name
    where t.active and upper(t.level) in ('A1','A2','B1')
    group by upper(t.level)
  )
  select jsonb_build_object(
    'A1', true,
    'A2', coalesce(bool_or(completion.done) filter (where level = 'A1'), false),
    'B1', coalesce(bool_or(completion.done) filter (where level = 'A2'), false),
    'B2', coalesce(bool_or(completion.done) filter (where level = 'B1'), false)
  ) into lessons from completion;

  select coalesce(array_agg(reward_key), '{}'::text[]) into claimed_chests
  from public.dm_progress_rewards
  where student_id = actor and kind = 'chest'
    and reward_key = any(array['bronze','silver','gold','crystal','legend']);

  for b in 0..4 loop
    cid := (array['bronze','silver','gold','crystal','legend'])[b+1];
    cl := (array[5,14,24,34,40])[b+1];
    ready := l >= cl;
    if b = 0 then
      ready := ready
               and coalesce(array_length(u0_arr, 1), 0) >= 3
               and u0_arr[1] = any(done_arr)
               and u0_arr[2] = any(done_arr)
               and u0_arr[3] = any(done_arr);
    elsif b = 1 then
      select count(*) into cnt from unnest(u0_arr) gs where gs = any(done_arr);
      ready := ready and cnt >= ceil(coalesce(array_length(u0_arr, 1), 0) / 2.0) and cnt > 0;
    else
      for n in 0..b-1 loop
        ready := ready and (comp->>n)::boolean;
      end loop;
    end if;
    ch := jsonb_set(ch, array[cid], to_jsonb(
      case
        when cid = any(claimed_chests) then 'claimed'
        when ready then 'ready'
        else 'locked'
      end
    ));
  end loop;

  return jsonb_build_object(
    'levelEarlyAccess', public.dm_level_early_access(actor),
    'level', l,
    'feed', feed,
    'done', done,
    'units', units,
    'complete', comp,
    'lessons', lessons,
    'chests', ch,
    'owned', coalesce(v#>'{karakter,sahip}', '[]'),
    'yo', v
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.dm_rally_start(actor uuid, run_key uuid, class_id integer, unit_ids integer[], question_deck jsonb, pace text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students;r public.dm_rally_runs;available int;ticks int;v jsonb;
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
 ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900));
 available:=case when st.energy>=st.energy_max then st.energy else least(st.energy_max,st.energy+ticks) end;
 if available<3 then raise exception 'Yarışa başlamak için 3 enerji gerekli.';end if;
 insert into public.dm_rally_runs(id,student_id,class_no,units,difficulty,deck) values(run_key,actor,class_id,unit_ids,pace,question_deck) returning * into r;
 update public.students set energy=available-3,energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end where id=actor;
 insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,-3,available-3,'ralli:'||run_key);
 return public.dm_rally_view(r)||jsonb_build_object('energy',available-3,'energyMax',st.energy_max);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_reef_route_levels()
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with bank as (
    select count(distinct (class_no,lower(trim(turkish)))) as words
    from public.word_bank where active and class_no between 1 and 10
      and trim(english)<>'' and trim(turkish)<>''
  ), route as (
    select level_no, sum(public.dm_cloud_level_size(level_no)) over (order by level_no) as words
    from generate_series(1, (select greatest(1,words/20+8)::integer from bank)) level_no
  )
  select coalesce((select min(level_no) from route, bank where route.words>=bank.words),1)
$function$;

CREATE OR REPLACE FUNCTION public.dm_reef_start(actor uuid, run_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; u public.dm_reef_progress; r public.dm_reef_runs;
  prem boolean; available int; ticks int; questions jsonb; more boolean; batch_size int;
begin
  select * into st from public.students where id=actor and status='approved' and role='student' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select * into r from public.dm_reef_runs where student_id=actor and run_id=run_key;
  if not found then
    insert into public.dm_reef_progress(student_id) values(actor) on conflict do nothing;
    select * into u from public.dm_reef_progress where student_id=actor;
    if u.completed then raise exception 'Geçersiz bölüm. Tüm resif rotası tamamlandı.'; end if;
    batch_size:=public.dm_cloud_level_size(u.level_no);
    prem:=public.dm_pwm_is_premium(actor);
    if not prem and u.free_used>=3 then raise exception 'Ücretsiz 3 oyun hakkın bitti.'; end if;
    available:=public.dm_pwm_energy(st);
    if available<5 then raise exception 'Oyuna başlamak için 5 enerji gerekli.'; end if;

    with bank as materialized (
      select distinct on (class_no, lower(trim(turkish)))
        class_no, unit_no, trim(english) as en, trim(turkish) as tr
      from public.word_bank
      where active and class_no between 1 and 10 and trim(english)<>'' and trim(turkish)<>''
      order by class_no, lower(trim(turkish)), unit_no, trim(english), trim(turkish)
    ), page as (
      select * from bank order by class_no, unit_no, lower(en), lower(tr) limit (batch_size+1) offset u.word_offset
    ), targets as (
      select * from page order by class_no,unit_no,lower(en),lower(tr) limit batch_size
    ), choices as (
      select t.*, array(
        select opt from (
          select t.en as opt union all
          select d.en from (
            select en from (select min(trim(english)) as en, bool_or(class_no=t.class_no) as same_class
              from public.word_bank
              where active and trim(english)<>'' and lower(trim(english))<>lower(t.en)
                and lower(trim(turkish))<>lower(t.tr)
                and lower(trim(english)) not in (select lower(trim(w.english)) from public.word_bank w
                  where w.active and lower(trim(w.turkish))=lower(t.tr))
              group by lower(trim(english))) pool
            order by same_class desc, random() limit 3
          ) d
        ) options order by random()
      ) as opts from targets t
    )
    select jsonb_agg(jsonb_build_object('tr',tr,'options',opts,'answer',array_position(opts,en)-1)
      order by class_no,unit_no,lower(en),lower(tr)), (select count(*)>batch_size from page) into questions,more
      from choices where cardinality(opts)=4;
    if questions is null then raise exception 'Geçersiz bölüm. Yeni kelime bulunamadı.'; end if;

    ticks:=greatest(0,floor(extract(epoch from now()-coalesce(st.energy_updated_at,now()))/900))::int;
    update public.students set energy=available-5,
      energy_updated_at=case when available>=st.energy_max then now() else coalesce(st.energy_updated_at,now())+ticks*interval '15 minutes' end
      where id=actor;
    insert into public.energy_transactions(student_id,change_amount,balance_after,reason)
      values(actor,-5,available-5,'premium-resif:'||run_key);
    if not prem then update public.dm_reef_progress set free_used=least(3,free_used+1) where student_id=actor; end if;
    insert into public.dm_reef_runs(student_id,run_id,level_no,rounds,has_more)
      values(actor,run_key,u.level_no,questions,more) returning * into r;
  end if;
  return public.dm_reef_status(actor)||jsonb_build_object('runId',run_key,'playedLevel',r.level_no,'result',r.result,
    'rounds',r.rounds);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_runners_words()
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  with words as (
    select distinct on (lower(trim(english))) trim(english) en, trim(turkish) tr
    from public.word_bank
    where active and class_no between 1 and 10
      and trim(english) ~ '^[A-Za-z][A-Za-z'' -]{1,23}$'
      and length(trim(turkish)) between 2 and 20 and trim(turkish) !~ '[,;/()]'
    order by lower(trim(english)), random()
  ), meanings as (
    select distinct on (lower(tr)) en,tr from words order by lower(tr), random()
  ), picks as (
    select en,tr from meanings order by random() limit 12
  )
  select jsonb_agg(jsonb_build_object('en',en,'tr',tr,'slot',floor(random()*6)::integer) order by random()) from picks;
$function$;

CREATE OR REPLACE FUNCTION public.dm_sapan_solo_play(p_actor uuid, p_run uuid, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  student public.students;
  run dm_private.sapan_solo_runs;
  access jsonb;
  next_question jsonb;
  balance jsonb;
  revision bigint;
  day text := to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
  grade integer;
begin
  select * into student from public.students where id=p_actor and role='student'
    and status='approved' and frozen_at is null for update;
  if not found or coalesce(student.profile->>'teacher_portal_guest','false')='true' then
    return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
  end if;
  if p_run is null then return jsonb_build_object('ok',false,'message','Geçersiz oyun oturumu.');end if;

  select * into run from dm_private.sapan_solo_runs where id=p_run and student_id=p_actor for update;
  if p_question is null then
    access := public.dm_sapan_access(p_actor,case when run.id is null then p_run else null end);
    if not (access->>'ok')::boolean then return access;end if;
    if run.id is null then
      grade := greatest(1,least(10,coalesce(student.selected_class,student.class_no,5)));
      next_question := public.dm_surf_question(grade,0,'{}');
      insert into dm_private.sapan_solo_runs(id,student_id,grade,question,seen)
        values(p_run,p_actor,grade,next_question,array[lower(next_question->>'en')]);
    else
      next_question := run.question;
    end if;
    return access||jsonb_build_object('question',public.dm_surf_client_question(next_question));
  end if;

  if run.id is null or run.started_at<clock_timestamp()-interval '2 hours' then
    return jsonb_build_object('ok',false,'message','Oyun oturumunun süresi doldu.');
  end if;
  if p_question=run.last_question then return run.last_reply;end if;
  if p_question::text<>run.question->>'id' or p_pick is null or p_pick not between 0 and 2 or
     (run.question->'options'->>p_pick) is distinct from (run.question->>'tr') then
    return jsonb_build_object('ok',false,'message','Atışın cevabı doğrulanamadı.');
  end if;
  if run.started_at>clock_timestamp()-make_interval(secs=>run.correct_count+1) then
    return jsonb_build_object('ok',false,'retry',true,'message','Atış doğrulanıyor…');
  end if;

  next_question := public.dm_surf_question(run.grade,run.correct_count+1,run.seen);
  insert into public.extra_data(student_id,key_name,value)
    values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(student.gold,0)))
    on conflict(student_id,key_name) do nothing;
  select value into balance from public.extra_data where student_id=p_actor and key_name='yo' for update;
  revision := greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((balance->>'guncelleme')::bigint,0)+1);
  balance := balance||jsonb_build_object('totalXp',coalesce((balance->>'totalXp')::numeric,0)+5,
    'guncelleme',revision,'dmRewardVersion',revision,'dmProgressProtocol',1);
  balance := jsonb_set(balance,'{xpGun}',case when balance#>>'{xpGun,tarih}'=day then balance->'xpGun'
    else jsonb_build_object('tarih',day,'xp',0) end);
  balance := jsonb_set(balance,'{xpGun,xp}',to_jsonb(coalesce((balance#>>'{xpGun,xp}')::numeric,0)+5));
  balance := jsonb_set(balance,'{log}',coalesce(balance->'log','{}'));
  balance := jsonb_set(balance,array['log',day],to_jsonb(coalesce((balance#>>array['log',day])::numeric,0)+5));
  update public.extra_data set value=balance,updated_at=now() where student_id=p_actor and key_name='yo';
  insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
    values(p_actor,'sapan-solo:'||p_run::text||':'||day,'sapan-firtinasi',run.grade,'{}',5,0)
    on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+5;

  access := jsonb_build_object('ok',true,'xp',5,'yo',balance,'question',public.dm_surf_client_question(next_question));
  update dm_private.sapan_solo_runs set correct_count=run.correct_count+1,
    question=next_question,seen=run.seen[greatest(1,cardinality(run.seen)-118):]||lower(next_question->>'en'),
    last_question=p_question,last_reply=access where id=p_run;
  return access;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_surf_play(p_actor uuid, p_op text, p_run uuid DEFAULT NULL::uuid, p_question uuid DEFAULT NULL::uuid, p_pick integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; s public.dm_surf_progress; today date:=(now() at time zone 'Europe/Istanbul')::date;
 day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD'); plan text; premium boolean; ads integer; remaining integer; grade integer;
 q jsonb; good boolean; v jsonb; ver bigint; result jsonb:='{}'; last_xp int:=0;
begin
 if p_op not in ('status','start','answer','finish') then raise exception 'Geçersiz işlem.';end if;
 select * into st from public.students where id=p_actor and status='approved' and role='student' and frozen_at is null for update;
 if not found or coalesce(st.profile->>'teacher_portal_guest','false')='true' or st.username='dijimedu_demo' then raise exception 'Kişisel öğrenci oturumu gerekli.';end if;
 insert into public.dm_surf_progress(student_id) values(p_actor) on conflict do nothing;
 select * into s from public.dm_surf_progress where student_id=p_actor for update;
 if s.reward_day<>today then s.reward_day:=today;s.used:=0;end if;
 plan:=public.dm_plan(p_actor,'student'); premium:=plan='premium_pro';
 select count(*)::int into ads from dm_ad_rewards.premium_offers where student_id=p_actor and game='dalga-sorfu' and reward_day=today and redeemed_at is not null;
 remaining:=case when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 grade:=case when coalesce(st.selected_class,st.class_no) between 1 and 10 then coalesce(st.selected_class,st.class_no) else 5 end;
 if p_op='start' then
  if p_run is null then raise exception 'Geçersiz oyun oturumu.';end if;
  if s.run_id is distinct from p_run then
   if remaining<=0 then return jsonb_build_object('ok',false,'message','Bugünkü oyun hakkın doldu.','premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
   if s.run_started_at is not null and s.run_started_at>clock_timestamp()-interval '1 second' then return jsonb_build_object('ok',false,'message','Yeni oyuna başlamak için bir saniye bekle.');end if;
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
 return result;
end $function$;

CREATE OR REPLACE FUNCTION public.dm_surf_question(p_grade integer, p_count integer, p_seen text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w record; opts jsonb; wanted boolean:=mod(p_count,3)<2;
begin
 select b.english en,b.turkish tr,b.class_no grade into w
 from public.word_bank b where b.active and b.class_no between 1 and greatest(9,p_grade) and length(trim(b.english)) between 1 and 26 and length(trim(b.turkish)) between 1 and 26
 and (case when wanted then b.class_no=p_grade else b.class_no<>p_grade end)
 and not(lower(trim(b.english))=any(coalesce(p_seen,'{}')))
 order by random() limit 1;
 if not found then
  select b.english en,b.turkish tr,b.class_no grade into w from public.word_bank b
  where b.active and length(trim(b.english)) between 1 and 26 and length(trim(b.turkish)) between 1 and 26
  and not(lower(trim(b.english))=any(coalesce(p_seen,'{}'))) order by random() limit 1;
 end if;
 if not found then
  select b.english en,b.turkish tr,b.class_no grade into w from public.word_bank b
  where b.active and length(trim(b.english)) between 1 and 26 and length(trim(b.turkish)) between 1 and 26 order by random() limit 1;
 end if;
 if not found then raise exception 'Kelime havuzu hazır değil.';end if;
 select jsonb_agg(v.tr order by random()) into opts from (
   select trim(w.tr) tr
   union all
   select q.tr from (select z.tr from (select distinct trim(b.turkish) tr from public.word_bank b where b.active and length(trim(b.turkish)) between 1 and 26 and lower(trim(b.turkish))<>lower(trim(w.tr))) z order by random() limit 2) q
 ) v;
 if jsonb_array_length(opts)<2 then raise exception 'Kelime seçenekleri hazır değil.';end if;
 return jsonb_build_object('id',gen_random_uuid(),'en',trim(w.en),'tr',trim(w.tr),'grade',w.grade,'options',opts);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_teacher_rally_start(grant_id uuid, actor uuid, run_key uuid, class_id integer, unit_ids integer[], question_deck jsonb, pace text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students;r public.dm_rally_runs;available int;ticks int;v jsonb;
begin
 select * into st from public.students where id=actor and status='approved' and role='student' for update;
 if not found then raise exception 'Öğrenci hesabı gerekli.';end if;
 select value into v from public.extra_data where student_id=actor and key_name='yo';
 perform 1 from public.teacher_portal_access a join public.teachers t on t.id=a.teacher_id where a.id=grant_id and a.state='approved' and t.active and t.frozen_at is null and st.teacher_id=a.teacher_id;
 if not found then raise exception 'Öğretmen erişimi gerekli.';end if;
 select * into r from public.dm_rally_runs where id=run_key;
 if found then if r.student_id<>actor then raise exception 'Yarış bulunamadı.';end if;return public.dm_rally_view(r);end if;
 if class_id is null or class_id not between 1 and 10 or cardinality(unit_ids) not between 1 and 10 or exists(select 1 from unnest(unit_ids) u where u is null or u not between 1 and 100) or pace not in ('easy','normal','hard') or jsonb_typeof(question_deck) is distinct from 'array' or jsonb_array_length(question_deck) not in (12,15) then raise exception 'Geçerli sınıf, ünite ve 12 veya 15 kelime gerekli.';end if;
 if exists(select 1 from jsonb_array_elements(question_deck) q where jsonb_typeof(q->'options') is distinct from 'array' or jsonb_array_length(q->'options')<>3 or (q->>'answer')::int not between 0 and 2 or nullif(q->>'word','') is null) then raise exception 'Geçersiz yarış kelimeleri.';end if;
 if (select count(*) from public.dm_rally_runs where student_id=actor and created_at>now()-interval '1 minute')>=5 then raise exception 'Yeni yarış için kısa bir süre bekle.';end if;
 insert into public.dm_rally_runs(id,student_id,class_no,units,difficulty,deck,ranking_only) values(run_key,actor,class_id,unit_ids,pace,question_deck,true) returning * into r;
 return public.dm_rally_view(r)||jsonb_build_object('energy',st.energy,'energyMax',st.energy_max);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_virtual_duel_start(p_token text, p_bot smallint, p_game text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; tries integer; plan text; grade integer; needed integer;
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
 if tries>=2 and plan='free' then return jsonb_build_object('ok',false,'paywall',true,'message','İki ücretsiz düello hakkın tamamlandı.'); end if;
 if tries>=2 and plan='pro' and (select count(*) from public.dm_virtual_duel_runs where student_id=s.id and created_at>=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')>=5 then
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
 insert into public.dm_virtual_duel_runs(student_id,bot_id,game_key,attempt_no,difficulty,questions,bot_score)
 values(s.id,p_bot,p_game,tries+1,this_difficulty,qs,this_bot) returning id into this_id;
 return jsonb_build_object('ok',true,'runId',this_id,'difficulty',this_difficulty,'attempt',tries+1,'remaining',greatest(0,1-tries),
 'game',p_game,'total',6,'question',jsonb_build_object('english',qs->0->>'english','options',qs->0->'options'),'botScore',0,'yourScore',0,'step',0);
end $function$;
