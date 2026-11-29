begin;

create table dm_private.social_push_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('follow','duel')),
  actor uuid not null,
  recipient uuid not null,
  source_id uuid not null,
  created_at timestamptz not null default now(),
  consumed_at timestamptz
);
create index social_push_events_actor_time on dm_private.social_push_events (actor,kind,created_at);
create index social_push_events_created on dm_private.social_push_events (created_at);
alter table dm_private.social_push_events enable row level security;
revoke all on dm_private.social_push_events from public,anon,authenticated;

create function dm_private.social_push_allowed(p_actor uuid,p_recipient uuid,p_kind text)
returns boolean language sql stable set search_path='' as $$
  select p_actor<>p_recipient
    and exists(select 1 from public.students s where s.id=p_actor and s.role='student' and s.status='approved' and s.frozen_at is null)
    and exists(select 1 from public.students s where s.id=p_recipient and s.role='student' and s.status='approved' and s.frozen_at is null)
    and public.dm_social_allowed(p_actor,case when p_kind='duel' then 'duels' else 'social' end)
    and public.dm_social_allowed(p_recipient,case when p_kind='duel' then 'duels' else 'social' end)
    and not public.dm_blocked(p_actor,p_recipient)
$$;

create function dm_private.queue_social_push() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_actor uuid; v_recipient uuid; v_kind text; v_event uuid;
begin
  if tg_table_name='dm_live_duels' then
    if new.kind<>'live' or new.status<>'searching' or new.target_id is null then return new; end if;
    v_actor:=new.host_id; v_recipient:=new.target_id; v_kind:='duel';
  else
    if new.event_type<>'takip' or new.target_student_id is null or new.payload ? 'event_id' then return new; end if;
    v_actor:=new.student_id; v_recipient:=new.target_student_id; v_kind:='follow';
  end if;

  if not exists(select 1 from public.dm_push_tokens where student_id=v_recipient)
    or not dm_private.social_push_allowed(v_actor,v_recipient,v_kind) then return new; end if;

  perform pg_advisory_xact_lock(hashtextextended('social-push:'||v_actor||':'||v_kind,0));
  if exists(select 1 from dm_private.social_push_events e where e.actor=v_actor and e.kind=v_kind
    and e.recipient=v_recipient and e.created_at>=now()-case when v_kind='follow' then interval '24 hours' else interval '1 minute' end)
    or (select count(*) from dm_private.social_push_events e where e.actor=v_actor and e.kind=v_kind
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

create function public.dm_take_social_push(p_event uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare event dm_private.social_push_events;
begin
  update dm_private.social_push_events set consumed_at=now()
  where id=p_event and consumed_at is null and created_at>=now()-interval '45 seconds'
  returning * into event;
  if not found or not dm_private.social_push_allowed(event.actor,event.recipient,event.kind) then return null; end if;

  if event.kind='duel' then
    if not exists(select 1 from public.dm_live_duels d where d.id=event.source_id and d.status='searching'
      and d.host_id=event.actor and d.target_id=event.recipient and d.created_at>now()-interval '13 seconds') then return null; end if;
  elsif not exists(select 1 from public.feed_events f where f.id=event.source_id and f.event_type='takip'
    and f.student_id=event.actor and f.target_student_id=event.recipient) then return null; end if;

  return jsonb_build_object('kind',event.kind,'recipient',event.recipient,
    'duelId', case when event.kind='duel' then event.source_id end,
    'expiresAt', case when event.kind='duel' then event.created_at+interval '15 seconds' end);
end $$;

revoke all on function dm_private.social_push_allowed(uuid,uuid,text),dm_private.queue_social_push(),
 public.dm_take_social_push(uuid) from public,anon,authenticated;
grant select,update on dm_private.social_push_events to service_role;
grant execute on function dm_private.social_push_allowed(uuid,uuid,text),public.dm_take_social_push(uuid) to service_role;

create trigger dm_push_follow after insert on public.feed_events
for each row when (new.event_type='takip' and new.target_student_id is not null)
execute function dm_private.queue_social_push();

create trigger dm_push_duel after insert on public.dm_live_duels
for each row when (new.kind='live' and new.target_id is not null)
execute function dm_private.queue_social_push();

select cron.schedule('dm-social-push-cleanup','18 2 * * *',
  'delete from dm_private.social_push_events where created_at<now()-interval ''2 days''');

commit;
