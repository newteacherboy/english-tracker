-- Live Word Race. Separate matchmaking, daily allowances and verified ad offers.
create table public.dm_word_races (
 id uuid primary key default gen_random_uuid(),
 host_id uuid not null references public.students(id) on delete cascade,
 guest_id uuid references public.students(id) on delete cascade,
 mode text not null check (mode in ('live','papi')),
 state text not null default 'seeking' check (state in ('seeking','running','finished','cancelled')),
 created_at timestamptz not null default clock_timestamp(),
 start_at timestamptz,
 course jsonb,
 papi_lanes jsonb,
 host_score jsonb,
 guest_score jsonb,
 winner text check (winner in ('host','guest','draw')),
 award jsonb
);
create index dm_word_races_host on public.dm_word_races(host_id,created_at desc);
create index dm_word_races_guest on public.dm_word_races(guest_id,start_at desc);
create index dm_word_races_seeking on public.dm_word_races(created_at) where state='seeking';
alter table public.dm_word_races enable row level security;
revoke all on public.dm_word_races from public, anon, authenticated;

do $$
declare previous_check text;
begin
 select pg_get_expr(conbin,conrelid) into strict previous_check
 from pg_constraint where conrelid='dm_ad_rewards.premium_offers'::regclass and conname='premium_offers_game_check';
 alter table dm_ad_rewards.premium_offers drop constraint premium_offers_game_check;
 execute format('alter table dm_ad_rewards.premium_offers add constraint premium_offers_game_check check ((%s) or game in (''race-live'', ''race-papi''))',previous_check);
end
$$;

create function dm_private.race_remaining(actor uuid, race_mode text) returns integer
language sql stable set search_path='' as $$
 select case when public.dm_plan(actor,'student')='premium_pro' then 999 else greatest(0,1
   + (select count(*) from dm_ad_rewards.premium_offers
      where student_id=actor and game='race-'||race_mode and redeemed_at is not null
      and reward_day=(now() at time zone 'Europe/Istanbul')::date)
   - (select count(*) from public.dm_word_races
      where mode=race_mode and state in ('running','finished') and start_at>=dm_private.duel_day_start()
      and (host_id=actor or guest_id=actor)))::int end
$$;

create function dm_private.race_course(h public.students, g public.students) returns jsonb
language sql volatile set search_path='' as $$
 with grades as (
   select greatest(1,least(8,coalesce(h.selected_class,h.class_no,5))) a,
          greatest(1,least(8,coalesce(g.selected_class,g.class_no,h.selected_class,h.class_no,5))) b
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
     and length(trim(w.turkish)) between 1 and 28 and w.class_no between 1 and 8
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
$$;

create function dm_private.race_score(course jsonb, steering jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare e jsonb; i integer:=0; correct integer:=0; shield boolean:=false;
 nitro int:=-1; slow int:=-1; tick int; ms int; moment int; distance double precision:=0;
begin
 if steering is null then return jsonb_build_object('correct',0,'distance',0,'played',false); end if;
 for tick in 0..449 loop
   moment:=tick*100;
   while i<jsonb_array_length(course) loop
     e:=course->i; ms:=(e->>'ms')::int;
     exit when ms>moment+99;
     if (steering->>i)::int=(e->>'lane')::int then
       case e->>'k'
         when 'word' then if (e->>'right')::boolean then correct:=correct+1; end if;
         when 'nitro' then nitro:=ms+3000;
         when 'shield' then shield:=true;
         when 'barrier' then if shield then shield:=false; else slow:=ms+1450; end if;
         else null;
       end case;
     end if;
     i:=i+1;
   end loop;
   distance:=distance + (17+23*moment/45000.0+case when moment<nitro then 11 else 0 end)
     * case when moment<slow then .58 else 1 end * .1;
 end loop;
 return jsonb_build_object('correct',correct,'distance',round(distance)::int,'played',true);
end
$$;

create function dm_private.race_view(d public.dm_word_races, actor uuid) returns jsonb
language plpgsql stable set search_path='' as $$
declare host boolean:=d.host_id=actor; them text; own_score jsonb; other_score jsonb; profile jsonb;
begin
 if d.mode='papi' then them:='Papi';
 else select username into them from public.students where id=case when host then d.guest_id else d.host_id end;
 end if;
 own_score:=case when host then d.host_score else d.guest_score end;
 other_score:=case when host then d.guest_score else d.host_score end;
 if d.state='finished' and d.award is not null and (host and d.winner='host' or not host and d.winner='guest') then
   select value into profile from public.extra_data where student_id=actor and key_name='yo';
 end if;
 return jsonb_build_object('ok',true,'id',d.id,'state',d.state,'mode',d.mode,'side',case when host then 'host' else 'guest' end,
    'opponent',them,'serverNow',statement_timestamp(),'startAt',d.start_at,
    'deadline',d.created_at+interval '30 seconds','course',case when d.state='running' then d.course end,
    'papiLanes',case when d.state='running' and d.mode='papi' then d.papi_lanes end,
    'me',own_score,'them',other_score,
    'outcome',case when d.winner='draw' then 'draw' when host and d.winner='host' or not host and d.winner='guest' then 'win' when d.winner is not null then 'lose' end,
    'xp',case when profile is not null then 300 else 0 end,'gold',case when profile is not null then 50 else 0 end,'yo',profile);
end
$$;

create function public.dm_word_race(p_token text, p_op text, p_race uuid default null, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.students; h public.students; d public.dm_word_races;
 now_at timestamptz:=clock_timestamp(); game_mode text:=p_data->>'mode'; remaining int;
 offer dm_ad_rewards.premium_offers; proof dm_ad_rewards.intents; deck jsonb; lanes jsonb;
 hs jsonb; gs jsonb; picked text; prize jsonb; is_host boolean; recent record;
 today date:=(now_at at time zone 'Europe/Istanbul')::date;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if p_op='invite' then
   if not public.dm_social_allowed(s.id,'duels') then return jsonb_build_object('ok',true); end if;
   select r.id,r.created_at,a.username into recent from public.dm_word_races r
   join public.students a on a.id=r.host_id
   where r.state='seeking' and r.created_at>now_at-interval '30 seconds' and r.id=p_race and r.host_id<>s.id
     and not public.dm_blocked(r.host_id,s.id) and public.dm_social_allowed(r.host_id,'duels');
   return jsonb_build_object('ok',true,'offer',case when recent.id is not null then
     jsonb_build_object('id',recent.id,'name',recent.username,'remainingMs',floor(extract(epoch from (recent.created_at+interval '30 seconds'-now_at))*1000)) end);
 end if;
 if p_op='rights' then return jsonb_build_object('ok',true,'live',dm_private.race_remaining(s.id,'live'),'papi',dm_private.race_remaining(s.id,'papi')); end if;
 -- Serialize matchmaking and quota consumption. Ordinary result reads lock only their race.
 if p_op in ('search','accept','papi','cancel','ad-prepare','ad-redeem') then
   perform pg_advisory_xact_lock(hashtextextended('dijimedu:word-race:match',0));
   now_at:=clock_timestamp();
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
 if p_op in ('search','accept','papi') then
   if p_op='papi' then game_mode:='papi'; else game_mode:='live'; end if;
   if game_mode='live' and not public.dm_social_allowed(s.id,'duels') then
     return jsonb_build_object('ok',false,'papiAvailable',true,'message','Canlı eşleşme bu hesapta kapalı.');
   end if;
   select * into d from public.dm_word_races
    where state='running' and start_at>now_at-interval '45 seconds' and (host_id=s.id or guest_id=s.id)
    order by start_at desc limit 1;
   if d.id is not null then return dm_private.race_view(d,s.id); end if;
   remaining:=dm_private.race_remaining(s.id,game_mode);
   if remaining<=0 then return jsonb_build_object('ok',false,'paywall',true,'mode',game_mode); end if;
   if p_op='papi' and p_race is not null then
     select * into d from public.dm_word_races where id=p_race and host_id=s.id for update;
     if d.id is null or d.state<>'seeking' or d.created_at>now_at-interval '30 seconds' then
       return jsonb_build_object('ok',false,'message','Canlı arama henüz sona ermedi.');
     end if;
   end if;
   if p_op='search' then
     select * into d from public.dm_word_races where state='seeking' and host_id=s.id
       and created_at>now_at-interval '30 seconds' order by created_at desc limit 1;
     if d.id is not null then return dm_private.race_view(d,s.id); end if;
   end if;
   if game_mode='live' then
     select r.* into d from public.dm_word_races r
       where r.state='seeking' and r.created_at>now_at-interval '30 seconds' and r.host_id<>s.id
       and (p_op='search' or r.id=p_race) and not public.dm_blocked(r.host_id,s.id)
       and public.dm_social_allowed(r.host_id,'duels') and dm_private.race_remaining(r.host_id,'live')>0
       order by r.created_at limit 1 for update;
     if d.id is null then
       if p_op='accept' then return jsonb_build_object('ok',false,'message','Bu yarış daveti artık açık değil.'); end if;
       insert into public.dm_word_races(host_id,mode) values(s.id,'live') returning * into d;
       return dm_private.race_view(d,s.id);
     end if;
     select * into h from public.students where id=d.host_id;
     deck:=dm_private.race_course(h,s);
   else
     deck:=dm_private.race_course(s,null::public.students);
   end if;
   if coalesce(jsonb_array_length(deck),0)<18 then return jsonb_build_object('ok',false,'message','Yarışın kelimeleri hazırlanamadı.'); end if;
   -- A seeker who gets a new match must not leave behind a second open invitation.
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
 if p_op not in ('poll','cancel','finish','result') then return jsonb_build_object('ok',false,'message','Geçersiz yarış işlemi.'); end if;
 select * into d from public.dm_word_races
 where id=p_race and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Yarış bulunamadı.'); end if;
 if p_op='cancel' and d.state='seeking' and d.host_id=s.id then
   update public.dm_word_races set state='cancelled' where id=d.id returning * into d;
 end if;
 if d.state<>'running' then return dm_private.race_view(d,s.id); end if;
 if now_at<d.start_at+interval '45 seconds' then
   if p_op='finish' then return jsonb_build_object('ok',false,'early',true,'message','Yarış henüz bitmedi.'); end if;
   return dm_private.race_view(d,s.id);
 end if;
 if p_op='poll' or p_op='cancel' then return dm_private.race_view(d,s.id); end if;
 is_host:=d.host_id=s.id;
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
 if picked='host' and (hs->>'correct')::int>0 then prize:=dm_private.duel_award(d.host_id,d.id,'race-host',300,50);
 elsif picked='guest' and d.guest_id is not null and (gs->>'correct')::int>0 then prize:=dm_private.duel_award(d.guest_id,d.id,'race-guest',300,50); end if;
 update public.dm_word_races set state='finished',host_score=hs,guest_score=gs,winner=picked,
   award=case when prize is not null then '{"xp":300,"gold":50}'::jsonb end
 where id=d.id returning * into d;
 return dm_private.race_view(d,s.id);
end
$$;

revoke all on function dm_private.race_remaining(uuid,text),dm_private.race_course(public.students,public.students),
 dm_private.race_score(jsonb,jsonb),dm_private.race_view(public.dm_word_races,uuid),
 public.dm_word_race(text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.dm_word_race(text,text,uuid,jsonb) to anon,authenticated;
