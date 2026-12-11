-- Reuse the open search so a late human acceptance and a Papi fallback cannot both count.
create or replace function public.dm_kafa_duel_fallback(p_token text,p_duel uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.students; d public.dm_live_duels;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 perform pg_advisory_xact_lock(1837451,20261212);
 select * into d from public.dm_live_duels
 where id=p_duel and mode='kafa' and kind='live' and host_id=s.id and target_id is null for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='matched' then return dm_private.duel_view(d,s.id); end if;
 if d.status<>'searching' then return jsonb_build_object('ok',false,'message','Arama sona erdi.'); end if;
 if d.created_at>clock_timestamp()-interval '10 seconds' then
  return jsonb_build_object('ok',false,'message','Rakip arama süresi henüz dolmadı.');
 end if;
 if dm_private.duel_kafa_remaining(s.id)=0 then
  return jsonb_build_object('ok',false,'paywall',true,'mode','kafa','message','Bugünkü Kafa Kupası düello hakkın bitti.');
 end if;
 update public.dm_live_duels set status='matched',vs_papi=true,matched_at=clock_timestamp()
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id);
end $$;
revoke all on function public.dm_kafa_duel_fallback(text,uuid) from public;
grant execute on function public.dm_kafa_duel_fallback(text,uuid) to anon,authenticated,service_role;

-- This RPC receives goals only from the Edge verifier, never from a player.
create or replace function public.dm_kafa_duel_score(p_actor uuid,p_duel uuid,p_goals integer,p_conceded integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 d public.dm_live_duels; host_turn boolean; starts timestamptz; score jsonb;
 h jsonb; g jsonb; winner text; reward jsonb; no_reward jsonb;
begin
 perform pg_advisory_xact_lock(1837451,20261212);
 select * into d from public.dm_live_duels
 where id=p_duel and mode='kafa' and p_actor in (host_id,guest_id) for update;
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
  guest_answers=case
   when d.vs_papi then coalesce(guest_answers,jsonb_build_array(
    jsonb_build_object('goals',p_conceded,'conceded',p_goals,'difference',p_conceded-p_goals)))
   when not host_turn then coalesce(guest_answers,jsonb_build_array(score))
   else guest_answers end
 where id=d.id returning * into d;
 if d.host_answers is null or d.guest_answers is null then return dm_private.duel_view(d,p_actor); end if;
 h:=d.host_answers->0;
 g:=d.guest_answers->0;
 winner:=case when ((h->>'difference')::int,(h->>'goals')::int)>((g->>'difference')::int,(g->>'goals')::int) then 'host'
  when ((h->>'difference')::int,(h->>'goals')::int)<((g->>'difference')::int,(g->>'goals')::int) then 'guest' else 'draw' end;
 reward:=jsonb_build_object('xp',300,'gold',50);
 no_reward:=jsonb_build_object('xp',0,'gold',0);
 if winner='host' then perform dm_private.duel_award(d.host_id,d.id,'host',300,50);
 elsif winner='guest' and not d.vs_papi then perform dm_private.duel_award(d.guest_id,d.id,'guest',300,50); end if;
 update public.dm_live_duels set status='finished',finished_at=now(),outcome=winner,
  host_reward=h||case when winner='host' then reward else no_reward end,
  guest_reward=g||case when winner='guest' and not d.vs_papi then reward else no_reward end
 where id=d.id returning * into d;
 return dm_private.duel_view(d,p_actor);
end $$;
revoke all on function public.dm_kafa_duel_score(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.dm_kafa_duel_score(uuid,uuid,integer,integer) to service_role;
