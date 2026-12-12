CREATE OR REPLACE FUNCTION public.dm_matchmaking_avatar(p_token text, p_game text, p_match uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    'karakter',jsonb_build_object('cins',value#>'{karakter,cins}','s',value#>'{karakter,s}','papi',value#>'{karakter,papi}'))
 into profile from public.extra_data where student_id=rival and key_name='yo';
 return coalesce(profile,'{}'::jsonb);
end
$function$;
