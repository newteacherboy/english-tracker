-- Targeted invitations have 30 seconds to accept. Quick matching retains its 15-second window.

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

CREATE OR REPLACE FUNCTION public.dm_duel_live_to_papi(p_token text, p_duel uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; d public.dm_live_duels; rights jsonb;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id=s.id for update;
 select * into d from public.dm_live_duels where id=p_duel and host_id=s.id for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='matched' then return dm_private.duel_view(d,s.id,true); end if;
 if d.status='searching' and d.hold_id is not null and d.hold_until>now() then
  return jsonb_build_object('ok',false,'message','Rakibin reklam izliyor, biraz bekle.');
 end if;
 if d.status<>'searching' or d.target_id is null or d.created_at>now()-interval '30 seconds' then
  return jsonb_build_object('ok',false,'message','Bu düello Papi''ye aktarılamadı.');
 end if;
 if d.created_at<=now()-interval '40 seconds' then
  rights:=dm_private.duel_rights(s.id);
  if (rights#>>'{live,remaining}')::int<=0 then
   update public.dm_live_duels set status='cancelled' where id=d.id;
   return jsonb_build_object('ok',false,'paywall',true,'kind','live','message','Bugünkü ücretsiz Canlı Düello hakkını kullandın.')||rights;
  end if;
 end if;
 update public.dm_live_duels set status='matched',vs_papi=true,matched_at=now(),papi_answers=dm_private.duel_papi_answers(d.questions),
  hold_id=null,hold_name=null,hold_until=null,hold_ad=false
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id,true);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_inbox(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; d public.dm_live_duels;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false); end if;
 if not public.dm_social_allowed(s.id,'duels') then return jsonb_build_object('ok',true); end if;
 select x.* into d from public.dm_live_duels x where x.status='searching' and x.kind='live' and x.created_at>now()-(case when x.target_id is null then interval '15 seconds' else interval '30 seconds' end) and x.host_id<>s.id and (x.target_id is null or x.target_id=s.id) and (x.hold_until is null or x.hold_until<=now()) and not public.dm_blocked(x.host_id,s.id) and public.dm_social_allowed(x.host_id,'duels') order by (x.target_id is not null) desc,x.created_at desc limit 1;
 if d.id is null then return jsonb_build_object('ok',true); end if;
 return jsonb_build_object('ok',true,'offer',jsonb_build_object('id',d.id,'name',d.host_name,'level',d.host_level,'to',case when d.target_id is not null then s.username end,'leftMs',greatest(0,extract(epoch from (d.created_at+(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end)-now()))*1000)::int));
end $function$;

-- Let APNs and FCM deliver the invitation until the same server deadline.
CREATE OR REPLACE FUNCTION public.dm_take_social_push(p_event uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare event dm_private.social_push_events;
begin
  update dm_private.social_push_events set consumed_at=now()
  where id=p_event and consumed_at is null and created_at>=now()-interval '45 seconds'
  returning * into event;
  if not found or not dm_private.social_push_allowed(event.actor,event.recipient,event.kind) then return null; end if;

  if event.kind='duel' then
    if not exists(select 1 from public.dm_live_duels d where d.id=event.source_id and d.status='searching'
      and d.host_id=event.actor and d.target_id=event.recipient and d.created_at>now()-interval '28 seconds') then return null; end if;
  elsif not exists(select 1 from public.feed_events f where f.id=event.source_id and f.event_type='takip'
    and f.student_id=event.actor and f.target_student_id=event.recipient) then return null; end if;

  return jsonb_build_object('kind',event.kind,'recipient',event.recipient,
    'duelId', case when event.kind='duel' then event.source_id end,
    'expiresAt', case when event.kind='duel' then event.created_at+interval '30 seconds' end);
end $function$;
