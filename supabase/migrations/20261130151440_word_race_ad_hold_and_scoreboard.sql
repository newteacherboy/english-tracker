alter table public.dm_word_races
  add column invite_hold_until timestamptz,
  add column invite_ad_until timestamptz,
  add column invite_hold_ended boolean not null default false;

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
   and r.invite_hold_until is null
   and (race_id is null or r.id=race_id) and r.host_id<>actor and (r.target_id is null or r.target_id=actor)
   and public.dm_social_allowed(actor,'duels') and public.dm_social_allowed(r.host_id,'duels')
   and not public.dm_blocked(r.host_id,actor)
 order by (r.target_id is not null) desc,r.created_at desc limit 1
$function$;

CREATE OR REPLACE FUNCTION dm_private.race_view(d public.dm_word_races, actor uuid)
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
    'inviteHold',case when host and d.state='seeking' and d.invite_hold_until is not null then
      jsonb_build_object('phase',case
        when d.invite_hold_ended or d.invite_hold_until<=statement_timestamp() then
          case when d.invite_ad_until is null then 'declined' else 'incomplete' end
        when d.invite_ad_until is null then 'accepted'
        when d.invite_ad_until>statement_timestamp() then 'advertising' else 'verifying' end,
      'name',(select username from public.students where id=d.target_id),
      'until',d.invite_hold_until,'adUntil',d.invite_ad_until) end,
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

-- Return only the existing public profile avatar fields to a participant.
create function public.dm_matchmaking_avatar(p_token text,p_game text,p_match uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor public.students; rival uuid; profile jsonb;
begin
 actor:=dm_private.duel_session(p_token);
 if actor.id is null or not public.dm_social_allowed(actor.id,'duels') then return '{}'::jsonb; end if;
 if p_game='duel' then
  select case when d.host_id=actor.id then coalesce(d.guest_id,d.hold_id,d.target_id) else d.host_id end
  into rival from public.dm_live_duels d where d.id=p_match and d.kind='live'
    and d.status in ('searching','matched') and d.created_at>statement_timestamp()-interval '3 minutes'
    and actor.id in (d.host_id,d.target_id,d.guest_id,d.hold_id);
 elsif p_game='race' then
  select case when d.host_id=actor.id then coalesce(d.guest_id,d.target_id) else d.host_id end
  into rival from public.dm_word_races d where d.id=p_match and d.mode='live'
    and d.state in ('seeking','running') and d.created_at>statement_timestamp()-interval '3 minutes'
    and actor.id in (d.host_id,d.target_id,d.guest_id);
 end if;
 if rival is null or public.dm_blocked(actor.id,rival) or not public.dm_social_allowed(rival,'duels') then return '{}'::jsonb; end if;
 select jsonb_build_object('profilKrk',value->'profilKrk',
    'karakter',jsonb_build_object('cins',value#>'{karakter,cins}','s',value#>'{karakter,s}'))
 into profile from public.extra_data where student_id=rival and key_name='yo';
 return coalesce(profile,'{}'::jsonb);
end
$$;
revoke all on function public.dm_matchmaking_avatar(text,text,uuid) from public;
grant execute on function public.dm_matchmaking_avatar(text,text,uuid) to anon,authenticated;
