-- Kafa Cup uses the existing invitation record, with a locally simulated turn per participant.
alter table public.dm_live_duels add column if not exists kafa_host_started_at timestamptz;
alter table public.dm_live_duels add column if not exists kafa_guest_started_at timestamptz;
alter table public.dm_live_duels drop constraint dm_live_duels_mode_check;
alter table public.dm_live_duels add constraint dm_live_duels_mode_check
 check (mode in ('classic','race','snow','fish','gallop','kafa'));

create or replace function dm_private.duel_kafa_remaining(actor uuid) returns integer
language sql stable set search_path = '' as $$
 select case public.dm_plan(actor,'student')
  when 'premium_pro' then 99
  else greatest(0,(case when public.dm_plan(actor,'student')='pro' then 3 else 1 end)-
   (select count(*)::int from public.dm_live_duels
    where mode='kafa' and matched_at>=dm_private.duel_day_start()
      and actor in (host_id,guest_id))) end
$$;
revoke all on function dm_private.duel_kafa_remaining(uuid) from public,anon,authenticated;

create or replace function public.dm_kafa_duel_turn(p_token text,p_duel uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.students; d public.dm_live_duels;
begin
 s:=dm_private.duel_session(p_token);
 select * into d from public.dm_live_duels where id=p_duel and mode='kafa' and s.id in (host_id,guest_id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='matched' and d.matched_at<=now()-interval '15 minutes' then
  update public.dm_live_duels set status='cancelled' where id=d.id returning * into d;
 end if;
 if d.status<>'matched' then return dm_private.duel_view(d,s.id); end if;
 update public.dm_live_duels set
  kafa_host_started_at=case when s.id=host_id then coalesce(kafa_host_started_at,clock_timestamp()) else kafa_host_started_at end,
  kafa_guest_started_at=case when s.id=guest_id then coalesce(kafa_guest_started_at,clock_timestamp()) else kafa_guest_started_at end
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id);
end $$;
revoke all on function public.dm_kafa_duel_turn(text,uuid) from public;
grant execute on function public.dm_kafa_duel_turn(text,uuid) to anon,authenticated,service_role;

-- This RPC receives goals only from the Edge verifier, never from a player.
create or replace function public.dm_kafa_duel_score(p_actor uuid,p_duel uuid,p_goals integer,p_conceded integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 d public.dm_live_duels; host_turn boolean; starts timestamptz; score jsonb;
 h jsonb; g jsonb; winner text; reward jsonb; no_reward jsonb;
begin
 perform pg_advisory_xact_lock(1837451,20261212);
 select * into d from public.dm_live_duels
 where id=p_duel and mode='kafa' and p_actor in (host_id,guest_id) and not vs_papi for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status<>'matched' then return dm_private.duel_view(d,p_actor); end if;
 if d.matched_at<=now()-interval '15 minutes' then
  update public.dm_live_duels set status='cancelled' where id=d.id returning * into d;
  return dm_private.duel_view(d,p_actor);
 end if;
 if p_goals is null or p_conceded is null or p_goals not between 0 and 60 or p_conceded not between 0 and 60 then
  return jsonb_build_object('ok',false,'message','Geçersiz maç skoru.');
 end if;
 host_turn:=d.host_id=p_actor;
 starts:=case when host_turn then d.kafa_host_started_at else d.kafa_guest_started_at end;
 if starts is null or starts>clock_timestamp()-interval '40 seconds' then
  return jsonb_build_object('ok',false,'message','Bu tur henüz tamamlanamaz.');
 end if;
 score:=jsonb_build_object('goals',p_goals,'conceded',p_conceded,'difference',p_goals-p_conceded);
 update public.dm_live_duels set
  host_answers=case when host_turn then coalesce(host_answers,jsonb_build_array(score)) else host_answers end,
  guest_answers=case when not host_turn then coalesce(guest_answers,jsonb_build_array(score)) else guest_answers end
 where id=d.id returning * into d;
 if d.host_answers is null or d.guest_answers is null then return dm_private.duel_view(d,p_actor); end if;
 h:=d.host_answers->0;
 g:=d.guest_answers->0;
 winner:=case when ((h->>'difference')::int,(h->>'goals')::int)>((g->>'difference')::int,(g->>'goals')::int) then 'host'
  when ((h->>'difference')::int,(h->>'goals')::int)<((g->>'difference')::int,(g->>'goals')::int) then 'guest' else 'draw' end;
 reward:=jsonb_build_object('xp',300,'gold',50);
 no_reward:=jsonb_build_object('xp',0,'gold',0);
 if winner='host' then perform dm_private.duel_award(d.host_id,d.id,'host',300,50);
 elsif winner='guest' then perform dm_private.duel_award(d.guest_id,d.id,'guest',300,50); end if;
 update public.dm_live_duels set status='finished',finished_at=now(),outcome=winner,
  host_reward=h||case when winner='host' then reward else no_reward end,
  guest_reward=g||case when winner='guest' then reward else no_reward end
 where id=d.id returning * into d;
 return dm_private.duel_view(d,p_actor);
end $$;
revoke all on function public.dm_kafa_duel_score(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.dm_kafa_duel_score(uuid,uuid,integer,integer) to service_role;
CREATE OR REPLACE FUNCTION dm_private.duel_view(d dm_live_duels, actor uuid, with_questions boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare me text := case when d.host_id = actor then 'host' else 'guest' end; r jsonb; v jsonb;
begin
 r := jsonb_build_object(
  'ok', true,
  'id', d.id,
  'kind', d.kind,
  'mode', coalesce(d.mode, 'classic'),
  'status', d.status,
  'side', me,
  'vsPapi', d.vs_papi,
  'grade', d.grade,
  'opponent', case when me = 'host' then case when d.vs_papi then 'Papi' else d.guest_name end else d.host_name end,
  'opponentLevel', case when me = 'host' then d.guest_level else d.host_level end,
  'matchedAt', d.matched_at,
  'serverNow', now(),
  'startAt', case when d.matched_at is not null and (not d.vs_papi or d.mode in ('snow','fish','gallop')) then d.matched_at + case when d.vs_papi then interval '3 seconds' else interval '6 seconds' end end
 );
 if d.status = 'searching' and d.hold_id is not null and d.hold_until > now() then
  r := r || jsonb_build_object('hold', jsonb_build_object(
   'name', d.hold_name,
   'ad', d.hold_ad,
   'leftMs', greatest(0, floor(extract(epoch from (d.hold_until - now())) * 1000))::int,
   'adLeftMs', case when d.hold_ad then greatest(0, floor(extract(epoch from (d.hold_until - now() - interval '15 seconds')) * 1000))::int end
  ));
 end if;
 if d.mode not in ('snow','fish','gallop','kafa') and with_questions and d.status in ('matched', 'finished') then
  r := r || jsonb_build_object('questions', d.questions, 'papi', case when d.vs_papi then d.papi_answers end);
 end if;
 if d.mode='kafa' then
  r:=r||jsonb_build_object(
   'kafaMyDone',case when me='host' then d.host_answers is not null else d.guest_answers is not null end,
   'kafaTheirDone',case when me='host' then d.guest_answers is not null else d.host_answers is not null end);
 end if;
 if d.status = 'finished' then
  select value into v from public.extra_data where student_id = actor and key_name = 'yo';
  r := r || jsonb_build_object(
   'outcome', case when d.outcome = 'draw' then 'draw' when d.outcome = me then 'win' else 'lose' end,
   'me', case when me = 'host' then d.host_reward else d.guest_reward end,
   'them', case when me = 'host' then d.guest_reward else d.host_reward end,
   'yo', v
  );
 end if;
 return r;
end $function$;


CREATE OR REPLACE FUNCTION dm_private.duel_rights(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare plan text; t0 timestamptz:=dm_private.duel_day_start(); today date:=(now() at time zone 'Europe/Istanbul')::date;
 live_used int; papi_used int; live_bonus int; papi_bonus int; unlimited boolean;
begin
 plan:=public.dm_plan(actor,'student');
 unlimited:=plan='premium_pro';
 select count(*) into live_used from public.dm_live_duels d where d.kind='live' and d.mode<>'kafa' and (
   (d.host_id=actor and d.created_at>=t0 and (d.status in ('matched','finished')
     or (d.status='searching' and (d.created_at>now()-interval '30 seconds' or d.hold_until>now()))))
   or (d.guest_id=actor and d.matched_at>=t0));
 select count(*) into papi_used from public.dm_live_duels d where d.kind='papi' and d.host_id=actor and d.created_at>=t0 and d.status<>'cancelled';
 select count(*) filter(where game='duel-live'),count(*) filter(where game='duel-papi') into live_bonus,papi_bonus
  from dm_ad_rewards.premium_offers where student_id=actor and reward_day=today and redeemed_at is not null and game in ('duel-live','duel-papi');
 return jsonb_build_object('plan',plan,'unlimited',unlimited,
  'live',jsonb_build_object('used',live_used,'limit',(case when plan='pro' then 3 else 1 end)+live_bonus,'remaining',case when unlimited then 99 else greatest(0,(case when plan='pro' then 3 else 1 end)+live_bonus-live_used) end),
  'papi',jsonb_build_object('used',papi_used,'limit',(case when plan='pro' then 5 else 2 end)+papi_bonus,'remaining',case when unlimited then 99 else greatest(0,(case when plan='pro' then 5 else 2 end)+papi_bonus-papi_used) end),
  'social',public.dm_social_allowed(actor,'duels'));
end $function$;


CREATE OR REPLACE FUNCTION public.dm_duel_live_search(p_token text, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
 v_mode text := case when p_mode in ('race','snow','fish','gallop','kafa') then p_mode else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 if v_mode='kafa' then
  perform pg_advisory_xact_lock(1837451,20261212);
  if not public.dm_social_allowed(s.id,'duels') then return jsonb_build_object('ok',false,'message','Düellolar hesabında kapalı.'); end if;
  if dm_private.duel_kafa_remaining(s.id)=0 then
   return jsonb_build_object('ok',false,'paywall',true,'mode','kafa','message','Bugünkü Kafa Kupası düello hakkın bitti.');
  end if;
 end if;
 perform 1 from public.students where id = s.id for update;
 update public.dm_live_duels set status = 'cancelled' where host_id = s.id and status = 'searching';
 rights := dm_private.duel_rights(s.id);
 if v_mode<>'kafa' and (rights#>>'{live,remaining}')::int <= 0 then
  return jsonb_build_object('ok', false, 'paywall', true, 'kind', 'live',
   'message', case when v_mode = 'race' then 'Bugünkü ücretsiz Cümle Yarışı düello hakkını kullandın.' else 'Bugünkü ücretsiz Canlı Düello hakkını kullandın.' end) || rights;
 end if;
 lvl := dm_private.duel_level(s.id);
 g := greatest(1, least(8, coalesce(s.selected_class, s.class_no, 5)));
 if (rights->>'social')::boolean then
  select * into d from public.dm_live_duels x
  where x.status = 'searching' and x.kind = 'live' and coalesce(x.mode, 'classic') = v_mode
   and x.target_id is null and x.host_id <> s.id and x.created_at > now() - interval '14 seconds'
   and (x.hold_until is null or x.hold_until <= now())
   and (v_mode<>'kafa' or dm_private.duel_kafa_remaining(x.host_id)>0)
   and not public.dm_blocked(x.host_id, s.id) and public.dm_social_allowed(x.host_id, 'duels')
  order by x.created_at limit 1 for update skip locked;
  if d.id is not null then
   update public.dm_live_duels
   set status = 'matched', guest_id = s.id, guest_name = s.username, guest_level = lvl, matched_at = now(),
       hold_id = null, hold_name = null, hold_until = null, hold_ad = false
   where id = d.id returning * into d;
   return dm_private.duel_view(d, s.id, true) || jsonb_build_object('joined', true);
  end if;
 end if;
 insert into public.dm_live_duels(kind, mode, host_id, grade, host_name, host_level, questions)
 values('live', v_mode, s.id, g, s.username, lvl, (case when v_mode='kafa' then '[]'::jsonb when v_mode in ('snow','fish','gallop') then dm_private.duel_arcade_questions(g, v_mode) else dm_private.duel_questions(g) end)) returning * into d;
 return dm_private.duel_view(d, s.id) || jsonb_build_object('broadcast', (rights->>'social')::boolean, 'level', lvl);
end $function$;


CREATE OR REPLACE FUNCTION public.dm_duel_live_invite(p_token text, p_target text, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.students; t public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
 v_mode text := case when p_mode in ('race','snow','fish','gallop','kafa') then p_mode else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 select * into t from public.students x where lower(trim(x.username)) = lower(trim(coalesce(p_target, ''))) limit 1;
 if t.id is null then return jsonb_build_object('ok', false, 'message', 'Bu oyuncu bulunamadı.'); end if;
 if t.id = s.id then return jsonb_build_object('ok', false, 'message', 'Kendinle düello yapamazsın.'); end if;
 if v_mode='kafa' then
  perform pg_advisory_xact_lock(1837451,20261212);
  if not public.dm_social_allowed(s.id,'duels') then return jsonb_build_object('ok',false,'message','Düellolar hesabında kapalı.'); end if;
  if dm_private.duel_kafa_remaining(s.id)=0 then
   return jsonb_build_object('ok',false,'paywall',true,'mode','kafa','message','Bugünkü Kafa Kupası düello hakkın bitti.');
  end if;
 end if;
 perform 1 from public.students where id = s.id for update;
 update public.dm_live_duels set status = 'cancelled' where host_id = s.id and status = 'searching';
 rights := dm_private.duel_rights(s.id);
 if not (rights->>'social')::boolean then return jsonb_build_object('ok', false, 'message', 'Düellolar hesabında kapalı.'); end if;
 if public.dm_blocked(s.id, t.id) or not public.dm_social_allowed(t.id, 'duels') then
  return jsonb_build_object('ok', false, 'message', 'Bu oyuncuya şu an düello daveti gönderilemiyor.');
 end if;
 if v_mode<>'kafa' and (rights#>>'{live,remaining}')::int <= 0 then
  return jsonb_build_object('ok', false, 'paywall', true, 'kind', 'live',
   'message', case when v_mode = 'race' then 'Bugünkü ücretsiz Cümle Yarışı düello hakkını kullandın.' else 'Bugünkü ücretsiz Canlı Düello hakkını kullandın.' end) || rights;
 end if;
 lvl := dm_private.duel_level(s.id);
 g := greatest(1, least(8, coalesce(s.selected_class, s.class_no, 5)));
 insert into public.dm_live_duels(kind, mode, host_id, target_id, grade, host_name, host_level, questions)
 values('live', v_mode, s.id, t.id, g, s.username, lvl, (case when v_mode='kafa' then '[]'::jsonb when v_mode in ('snow','fish','gallop') then dm_private.duel_arcade_questions(g, v_mode) else dm_private.duel_questions(g) end)) returning * into d;
 return dm_private.duel_view(d, s.id) || jsonb_build_object('broadcast', true, 'level', lvl, 'target', t.username);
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
 if exists(select 1 from public.dm_live_duels where id=p_duel and mode='kafa') then
  perform pg_advisory_xact_lock(1837451,20261212);
 end if;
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
 if d.mode='kafa' then
  if not public.dm_social_allowed(d.host_id,'duels') or dm_private.duel_kafa_remaining(d.host_id)=0 then
   return jsonb_build_object('ok',false,'taken',true,'message','Rakibin bu düelloya artık katılamıyor.');
  end if;
  if dm_private.duel_kafa_remaining(s.id)=0 then
   return jsonb_build_object('ok',false,'paywall',true,'mode','kafa','message','Bugünkü Kafa Kupası düello hakkın bitti.');
  end if;
 end if;
 if d.mode<>'kafa' and (rights#>>'{live,remaining}')::int<=0 then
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
  if d.target_id is not null or d.mode='kafa' then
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
 if d.mode='kafa' then return jsonb_build_object('ok',false,'message','Kafa Kupası düellosu için rakip gerekli.'); end if;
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
 update public.dm_live_duels set status='matched',vs_papi=true,matched_at=now(),papi_answers=case when d.mode not in ('snow','fish','gallop') then dm_private.duel_papi_answers(d.questions) end,
  hold_id=null,hold_name=null,hold_until=null,hold_ad=false
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id,true);
end $function$;


CREATE OR REPLACE FUNCTION public.dm_duel_finish(p_token text, p_duel uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; d public.dm_live_duels; side text;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if not dm_private.duel_valid_answers(p_answers) then return jsonb_build_object('ok',false,'message','Geçersiz düello sonucu.'); end if;
 select * into d from public.dm_live_duels where id=p_duel and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='finished' then return dm_private.duel_view(d,s.id); end if;
 if d.mode in ('snow','fish','gallop','kafa') then return jsonb_build_object('ok',false,'message','Cevaplar maç sırasında gönderilir.'); end if;
 if d.status<>'matched' then return jsonb_build_object('ok',false,'message','Düello başlamadı.'); end if;
 if jsonb_array_length(p_answers)<>jsonb_array_length(d.questions) then return jsonb_build_object('ok',false,'message','Geçersiz düello sonucu.'); end if;
 side:=case when d.host_id=s.id then 'host' else 'guest' end;
 if side='host' and d.host_answers is null then
  update public.dm_live_duels set host_answers=p_answers where id=d.id returning * into d;
 elsif side='guest' and d.guest_answers is null then
  update public.dm_live_duels set guest_answers=p_answers where id=d.id returning * into d;
 end if;
 if d.vs_papi or (d.host_answers is not null and d.guest_answers is not null) then
  d:=dm_private.duel_settle(d);
 end if;
 return dm_private.duel_view(d,s.id);
end $function$;


CREATE OR REPLACE FUNCTION dm_private.duel_settle(d dm_live_duels)
 RETURNS dm_live_duels
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 hs jsonb; gs jsonb;
 host_hp int; guest_hp int;
 res text; hr jsonb; gr jsonb; empty jsonb;
 h_fin boolean; g_fin boolean;
 h_fms bigint; g_fms bigint;
begin
 if d.status = 'finished' or d.mode='kafa' then return d; end if;
 select coalesce(jsonb_agg('{}'::jsonb), '[]'::jsonb) into empty from generate_series(1, jsonb_array_length(d.questions));

 if d.mode in ('snow','fish','gallop') then
  hs := dm_private.duel_arcade_score(case when d.mode='gallop' then dm_private.duel_gallop_deck(d.questions,true) else d.questions end, d.host_answers);
  gs := dm_private.duel_arcade_score(case when d.mode='gallop' then dm_private.duel_gallop_deck(d.questions,false) else d.questions end, d.guest_answers);
  host_hp := greatest(0, 3 - (hs->>'errors')::int);
  guest_hp := greatest(0, 3 - (gs->>'errors')::int);
  res := case
   when d.host_answers->-1->>'c' = '-1' or host_hp = 0 then 'guest'
   when d.guest_answers->-1->>'c' = '-1' or guest_hp = 0 then 'host'
   when (hs->>'correct')::int > (gs->>'correct')::int then 'host'
   when (gs->>'correct')::int > (hs->>'correct')::int then 'guest'
   else 'draw'
  end;
 elsif coalesce(d.mode, 'classic') = 'race' then
  hs := dm_private.duel_race_score(d.questions, coalesce(d.host_answers, empty));
  gs := dm_private.duel_race_score(d.questions, coalesce(case when d.vs_papi then d.papi_answers else d.guest_answers end, empty));
  host_hp := least(100, round((hs->>'correct')::int * 100.0 / greatest(1, (hs->>'target')::int)))::int;
  guest_hp := least(100, round((gs->>'correct')::int * 100.0 / greatest(1, (gs->>'target')::int)))::int;
  h_fin := coalesce((hs->>'finished')::boolean, false);
  g_fin := coalesce((gs->>'finished')::boolean, false);
  h_fms := (hs->>'finishMs')::bigint;
  g_fms := (gs->>'finishMs')::bigint;

  res := case
   when h_fin and not g_fin then 'host'
   when g_fin and not h_fin then 'guest'
   when h_fin and g_fin then
    case
     when h_fms < g_fms then 'host'
     when g_fms < h_fms then 'guest'
     when (hs->>'score')::int > (gs->>'score')::int then 'host'
     when (gs->>'score')::int > (hs->>'score')::int then 'guest'
     else 'draw'
    end
   when (hs->>'correct')::int > (gs->>'correct')::int then 'host'
   when (gs->>'correct')::int > (hs->>'correct')::int then 'guest'
   when (hs->>'score')::int > (gs->>'score')::int then 'host'
   when (gs->>'score')::int > (hs->>'score')::int then 'guest'
   when (hs->>'ms')::bigint < (gs->>'ms')::bigint then 'host'
   when (gs->>'ms')::bigint < (hs->>'ms')::bigint then 'guest'
   else 'draw'
  end;
 else
  hs := dm_private.duel_score(d.questions, coalesce(d.host_answers, empty));
  gs := dm_private.duel_score(d.questions, coalesce(case when d.vs_papi then d.papi_answers else d.guest_answers end, empty));
  host_hp := greatest(0, 100 - (gs->>'damage')::int);
  guest_hp := greatest(0, 100 - (hs->>'damage')::int);
  res := case
   when host_hp > guest_hp then 'host'
   when guest_hp > host_hp then 'guest'
   when (hs->>'ms')::bigint < (gs->>'ms')::bigint then 'host'
   when (gs->>'ms')::bigint < (hs->>'ms')::bigint then 'guest'
   else 'draw'
  end;
 end if;

 hr := case
  when d.host_answers is null then jsonb_build_object('xp', 0, 'gold', 0)
  when res = 'host' then jsonb_build_object('xp', 300, 'gold', 50)
  when res = 'draw' then jsonb_build_object('xp', 150, 'gold', 0)
  else jsonb_build_object('xp', 0, 'gold', 0)
 end;
 gr := case
  when d.vs_papi or d.guest_id is null or d.guest_answers is null then jsonb_build_object('xp', 0, 'gold', 0)
  when res = 'guest' then jsonb_build_object('xp', 300, 'gold', 50)
  when res = 'draw' then jsonb_build_object('xp', 150, 'gold', 0)
  else jsonb_build_object('xp', 0, 'gold', 0)
 end;

 if (hr->>'xp')::int > 0 then perform dm_private.duel_award(d.host_id, d.id, 'host', (hr->>'xp')::int, (hr->>'gold')::int); end if;
 if (gr->>'xp')::int > 0 then perform dm_private.duel_award(d.guest_id, d.id, 'guest', (gr->>'xp')::int, (gr->>'gold')::int); end if;

 update public.dm_live_duels
 set status = 'finished',
     outcome = res,
     finished_at = now(),
     host_reward = hr || jsonb_build_object('hp', host_hp) || hs,
     guest_reward = gr || jsonb_build_object('hp', guest_hp) || gs
 where id = d.id returning * into d;
 return d;
end $function$;


CREATE OR REPLACE FUNCTION public.dm_duel_result(p_token text, p_duel uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; d public.dm_live_duels;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 select * into d from public.dm_live_duels where id=p_duel and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.mode='kafa' then
  if d.status='matched' and d.matched_at<=now()-interval '15 minutes' then
   update public.dm_live_duels set status='cancelled' where id=d.id returning * into d;
  end if;
  return dm_private.duel_view(d,s.id);
 end if;
 if d.status = 'matched' and d.mode in ('snow','fish','gallop') then return public.dm_duel_arcade_play(p_token, p_duel); end if;
 if d.status='matched' and d.mode not in ('snow','fish','gallop') and d.matched_at<=now()-interval '240 seconds' then d:=dm_private.duel_settle(d); end if;
 return dm_private.duel_view(d,s.id);
end $function$;
