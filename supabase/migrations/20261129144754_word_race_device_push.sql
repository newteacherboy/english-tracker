-- Only individually addressed Word Race invitations use the native push channel.
alter table dm_private.social_push_events drop constraint social_push_events_kind_check;
alter table dm_private.social_push_events add constraint social_push_events_kind_check check(kind in ('follow','duel','race'));

create or replace function dm_private.queue_social_push() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_recipient uuid; v_kind text; v_event uuid;
begin
  if tg_table_name='dm_live_duels' then
    if new.kind<>'live' or new.status<>'searching' or new.target_id is null then return new; end if;
    v_actor:=new.host_id; v_recipient:=new.target_id; v_kind:='duel';
  elsif tg_table_name='dm_word_races' then
    if new.mode<>'live' or new.state<>'seeking' or new.target_id is null then return new; end if;
    v_actor:=new.host_id; v_recipient:=new.target_id; v_kind:='race';
  else
    if new.event_type<>'takip' or new.target_student_id is null or new.payload ? 'event_id' then return new; end if;
    v_actor:=new.student_id; v_recipient:=new.target_student_id; v_kind:='follow';
  end if;

  if not exists(select 1 from public.dm_push_tokens where student_id=v_recipient)
    or not dm_private.social_push_allowed(v_actor,v_recipient,case when v_kind='race' then 'duel' else v_kind end) then return new; end if;

  perform pg_advisory_xact_lock(hashtextextended('social-push:'||v_actor||':'||case when v_kind='race' then 'duel' else v_kind end,0));
  if exists(select 1 from dm_private.social_push_events e where e.actor=v_actor and (e.kind=v_kind or v_kind in ('duel','race') and e.kind in ('duel','race'))
    and e.recipient=v_recipient and e.created_at>=now()-case when v_kind='follow' then interval '24 hours' else interval '1 minute' end)
    or (select count(*) from dm_private.social_push_events e where e.actor=v_actor and (e.kind=v_kind or v_kind in ('duel','race') and e.kind in ('duel','race'))
    and e.created_at>=now()-interval '10 minutes')>=8 then return new; end if;

  insert into dm_private.social_push_events(kind,actor,recipient,source_id)
    values(v_kind,v_actor,v_recipient,new.id) returning id into v_event;

  perform net.http_post(
    url:='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/push',
    body:=jsonb_build_object('action','socialEvent','event',v_event),
    headers:='{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds:=25000);
  return new;
exception when others then
  raise log 'Unable to enqueue social push (%): %',tg_table_name,sqlstate;
  return new;
end $$;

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
  if not found or not dm_private.social_push_allowed(event.actor,event.recipient,case when event.kind='race' then 'duel' else event.kind end) then return null; end if;

  if event.kind='duel' then
    if not exists(select 1 from public.dm_live_duels d where d.id=event.source_id and d.status='searching'
      and d.host_id=event.actor and d.target_id=event.recipient and d.created_at>now()-interval '28 seconds') then return null; end if;
  elsif event.kind='race' then
    if not exists(select 1 from public.dm_word_races d where d.id=event.source_id and d.state='seeking'
      and d.host_id=event.actor and d.target_id=event.recipient and d.created_at>now()-interval '28 seconds') then return null; end if;
  elsif not exists(select 1 from public.feed_events f where f.id=event.source_id and f.event_type='takip'
    and f.student_id=event.actor and f.target_student_id=event.recipient) then return null; end if;

  return jsonb_build_object('kind',event.kind,'recipient',event.recipient,
    'duelId', case when event.kind in ('duel','race') then event.source_id end,
    'expiresAt', case when event.kind in ('duel','race') then event.created_at+interval '30 seconds' end);
end $function$;

grant select on public.dm_word_races to service_role;
create trigger dm_push_word_race after insert on public.dm_word_races
for each row when (new.mode='live' and new.target_id is not null)
execute function dm_private.queue_social_push();
