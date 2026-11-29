-- Open matchmaking lasts 15 seconds. Direct invitations retain 30 seconds.

CREATE OR REPLACE FUNCTION public.dm_duel_inbox(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; d public.dm_live_duels; race_offer jsonb;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false); end if;
 if not public.dm_social_allowed(s.id,'duels') then return jsonb_build_object('ok',true); end if;
 race_offer:=dm_private.race_invite_offer(s.id,null);
 select x.* into d from public.dm_live_duels x where x.status='searching' and x.kind='live' and x.created_at>now()-(case when x.target_id is null then interval '15 seconds' else interval '30 seconds' end) and x.host_id<>s.id and (x.target_id is null or x.target_id=s.id) and (x.hold_until is null or x.hold_until<=now()) and not public.dm_blocked(x.host_id,s.id) and public.dm_social_allowed(x.host_id,'duels') order by (x.target_id is not null) desc,x.created_at desc limit 1;
 if d.id is null then return jsonb_build_object('ok',true,'raceOffer',race_offer); end if;
 return jsonb_build_object('ok',true,'raceOffer',race_offer,'offer',jsonb_build_object('id',d.id,'name',d.host_name,'level',d.host_level,'to',case when d.target_id is not null then s.username end,'leftMs',greatest(0,extract(epoch from (d.created_at+(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end)-now()))*1000)::int));
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_live_accept(p_token text, p_duel uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; rights jsonb; d public.dm_live_duels; mine boolean; open_ok boolean;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id=s.id for update;
 rights:=dm_private.duel_rights(s.id);
 if not (rights->>'social')::boolean then return jsonb_build_object('ok',false,'message','Düellolar hesabında kapalı.'); end if;
 select * into d from public.dm_live_duels where id=p_duel for update;
 if d.id is null then return jsonb_build_object('ok',false,'taken',true,'message','Bu düello artık açık değil.'); end if;
 if d.target_id is not null and d.target_id<>s.id then
  return jsonb_build_object('ok',false,'taken',true,'message','Bu davet sana gönderilmedi.');
 end if;
 -- An acceptance whose response was lost may be retried by the same guest.
 if d.status='matched' and d.kind='live' and d.guest_id=s.id and not d.vs_papi then
  return dm_private.duel_view(d,s.id,true);
 end if;
 if d.host_id=s.id then return jsonb_build_object('ok',false,'message','Kendi düellonu kabul edemezsin.'); end if;
 mine:=coalesce(d.hold_id=s.id and d.hold_until>now(),false);
 if d.status<>'searching' or d.kind<>'live' then
  return jsonb_build_object('ok',false,'taken',true,'message',case when mine or coalesce(d.hold_id=s.id,false) then 'Rakibin artık bekleyemedi.'
   when d.target_id is not null then 'Bu davetin süresi doldu.' else 'Bu düelloyu başkası kaptı.' end);
 end if;
 if d.hold_id is not null and d.hold_until>now() and not mine then
  return jsonb_build_object('ok',false,'taken',true,'message','Bu düelloyu başkası kaptı.');
 end if;
 open_ok:=mine or coalesce(d.created_at>now()-(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end),false);
 if not open_ok then
  return jsonb_build_object('ok',false,'taken',true,'message',case when coalesce(d.hold_id=s.id,false) then 'Bekleme süresi doldu.'
   when d.target_id is not null then 'Bu davetin süresi doldu.' else 'Bu düelloyu başkası kaptı.' end);
 end if;
 if public.dm_blocked(d.host_id,s.id) then return jsonb_build_object('ok',false,'taken',true,'message','Bu düello artık açık değil.'); end if;
 if (rights#>>'{live,remaining}')::int<=0 then
  -- Hakkı yok: düelloyu ona ayır (karar için 20 sn). Zaten ayrılmışsa süreyi uzatma.
  if not mine then
   update public.dm_live_duels set hold_id=s.id,hold_name=s.username,hold_until=now()+interval '20 seconds',hold_ad=false
   where id=d.id returning * into d;
  end if;
  return jsonb_build_object('ok',false,'paywall',true,'kind','live','hold',true,'duel',d.id,'host',d.host_name,
   'holdLeftMs',greatest(0,floor(extract(epoch from (d.hold_until-now()))*1000))::int,
   'message','Bugünkü ücretsiz Canlı Düello hakkını kullandın.')||rights;
 end if;
 update public.dm_live_duels set status='matched',guest_id=s.id,guest_name=s.username,guest_level=dm_private.duel_level(s.id),matched_at=now(),
  hold_id=null,hold_name=null,hold_until=null,hold_ad=false
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id,true);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_live_poll(p_token text, p_duel uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; d public.dm_live_duels;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 select * into d from public.dm_live_duels where id=p_duel and host_id=s.id for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='searching' and d.hold_id is not null and d.hold_until>now() then
  return dm_private.duel_view(d,s.id);
 end if;
 if d.status='searching' and d.created_at<=now()-(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end) then
  if d.target_id is not null then
   return dm_private.duel_view(d,s.id)||jsonb_build_object('expired',true,'heldBy',case when d.hold_id is not null then d.hold_name end);
  end if;
  update public.dm_live_duels set status='matched',vs_papi=true,matched_at=now(),papi_answers=dm_private.duel_papi_answers(d.questions)
  where id=d.id returning * into d;
 end if;
 return dm_private.duel_view(d,s.id,d.status='matched');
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
 g:=greatest(1,least(8,coalesce(s.selected_class,s.class_no,5)));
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

CREATE OR REPLACE FUNCTION dm_private.race_invite_offer(actor uuid, race_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select jsonb_build_object('id',r.id,'name',a.username,'targeted',r.target_id is not null,
   'remainingMs',floor(extract(epoch from (r.created_at+(case when r.target_id is null then interval '15 seconds' else interval '30 seconds' end)-statement_timestamp()))*1000)::int)
 from public.dm_word_races r join public.students a on a.id=r.host_id
 where r.state='seeking' and r.created_at>statement_timestamp()-(case when r.target_id is null then interval '15 seconds' else interval '30 seconds' end)
   and (race_id is null or r.id=race_id) and r.host_id<>actor and (r.target_id is null or r.target_id=actor)
   and public.dm_social_allowed(actor,'duels') and public.dm_social_allowed(r.host_id,'duels')
   and not public.dm_blocked(r.host_id,actor)
 order by (r.target_id is not null) desc,r.created_at desc limit 1
$function$;

CREATE OR REPLACE FUNCTION dm_private.race_view(d dm_word_races, actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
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
    'deadline',d.created_at+(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end),'course',case when d.state='running' then d.course end,
    'papiLanes',case when d.state='running' and d.mode='papi' then d.papi_lanes end,
    'me',own_score,'them',other_score,
    'outcome',case when d.winner='draw' then 'draw' when host and d.winner='host' or not host and d.winner='guest' then 'win' when d.winner is not null then 'lose' end,
    'xp',case when profile is not null then 300 else 0 end,'gold',case when profile is not null then 50 else 0 end,'yo',profile);
end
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
 today date:=(now_at at time zone 'Europe/Istanbul')::date;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if p_op='invite' then
   return jsonb_build_object('ok',true,'offer',dm_private.race_invite_offer(s.id,p_race));
 end if;
 if p_op='rights' then return jsonb_build_object('ok',true,'live',dm_private.race_remaining(s.id,'live'),'papi',dm_private.race_remaining(s.id,'papi')); end if;
 -- Serialize matchmaking and quota consumption. Ordinary result reads lock only their race.
 if p_op in ('search','challenge','accept','papi','cancel','ad-prepare','ad-redeem') then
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
   if remaining<=0 then return jsonb_build_object('ok',false,'paywall',true,'mode',game_mode); end if;
   if p_op='papi' and p_race is not null then
     select * into d from public.dm_word_races where id=p_race and host_id=s.id for update;
     if d.id is null or d.state<>'seeking' or d.created_at>now_at-(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end) then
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
       where r.state='seeking' and r.created_at>now_at-(case when r.target_id is null then interval '15 seconds' else interval '30 seconds' end) and r.host_id<>s.id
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
$function$;
