create table dm_private.sapan_matches (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.students(id) on delete cascade,
  guest_id uuid references public.students(id) on delete cascade,
  is_quick boolean not null default false,
  declined_by uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  started_at timestamptz,
  turn_deadline timestamptz,
  state text not null default 'invited'
    check (state in ('invited','playing','finished','cancelled')),
  expires_at timestamptz not null default (now() + interval '30 seconds'),
  seed integer not null default floor(random() * 2000000000)::integer,
  turn integer not null default 0 check (turn between 0 and 10),
  shot jsonb,
  shot_scores jsonb not null default '{}'::jsonb,
  host_score integer not null default 0,
  guest_score integer not null default 0
);
create index sapan_matches_host on dm_private.sapan_matches (host_id, expires_at);
create index sapan_matches_queue on dm_private.sapan_matches (expires_at) where state = 'invited';
create index sapan_matches_guest on dm_private.sapan_matches (guest_id, expires_at);
alter table dm_private.sapan_matches enable row level security;
revoke all on dm_private.sapan_matches from public, anon, authenticated;

do $sapan_constraint$
declare previous_check text;
begin
  select pg_get_expr(conbin, conrelid) into strict previous_check
    from pg_constraint where conrelid='dm_ad_rewards.premium_offers'::regclass
      and conname='premium_offers_game_check';
  alter table dm_ad_rewards.premium_offers drop constraint premium_offers_game_check;
  execute format('alter table dm_ad_rewards.premium_offers add constraint premium_offers_game_check check ((%s) or game = %L)', previous_check, 'sapan-duel');
end $sapan_constraint$;

create function dm_private.sapan_remaining(actor_id uuid) returns integer
language sql stable set search_path = '' as $sapan_remaining$
  select case when public.dm_plan(actor_id,'student') = 'premium_pro' then 999 else greatest(0, 1
    + (select count(*) from dm_ad_rewards.premium_offers
        where student_id = actor_id and game = 'sapan-duel' and redeemed_at is not null
          and reward_day = (now() at time zone 'Europe/Istanbul')::date)
    - (select count(*) from dm_private.sapan_matches
        where started_at >= dm_private.duel_day_start() and actor_id in (host_id, guest_id)))::integer end
$sapan_remaining$;
revoke all on function dm_private.sapan_remaining(uuid) from public, anon, authenticated;

create function public.dm_sapan_duel(p_token text, p_op text, p_id uuid default null, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor public.students;
  opponent public.students;
  match dm_private.sapan_matches;
  now_at timestamptz := now();
  reward_today date := (now() at time zone 'Europe/Istanbul')::date;
  offer dm_ad_rewards.premium_offers;
  proof dm_ad_rewards.intents;
  fail_quota constant jsonb := '{"ok":false,"paywall":true}'::jsonb;
  is_host boolean;
  is_turn boolean;
  score_side text;
  dx integer;
  dy integer;
  score integer;
  other_score integer;
begin
  actor := dm_private.duel_session(p_token);
  if actor.id is null then return jsonb_build_object('ok', false); end if;

  if p_op in ('search','invite','accept') then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('sapan-matchmaking', 0));
  end if;
  if p_op in ('ad-prepare','ad-redeem') then
    perform 1 from public.students where id = actor.id for update;
    if p_op = 'ad-prepare' then
      if dm_private.sapan_remaining(actor.id) > 0 then return '{"ok":true,"claimed":true}'::jsonb; end if;
      if exists (select 1 from dm_ad_rewards.intents i where i.student_id = actor.id
          and i.claimed_at is null and i.canceled_at is null and i.expires_at > now_at) then
        return jsonb_build_object('ok',false,'message','Açık reklam isteğinin tamamlanmasını bekle.');
      end if;
      update dm_ad_rewards.premium_offers set expires_at = now_at
        where student_id = actor.id and game = 'sapan-duel' and ad_id is null and expires_at > now_at;
      insert into dm_ad_rewards.premium_offers (student_id,game)
        values (actor.id,'sapan-duel') returning * into offer;
      return jsonb_build_object('ok',true,'offerId',offer.id);
    end if;
    select * into offer from dm_ad_rewards.premium_offers
      where id = p_id and student_id = actor.id and game = 'sapan-duel' for update;
    if offer.id is null then return jsonb_build_object('ok',false,'message','Reklam teklifi bulunamadı.'); end if;
    if offer.ad_id is null then
      select i.* into proof from dm_ad_rewards.intents i where i.student_id = actor.id and i.kind = 'energy'
        and i.claimed_at is not null and i.transaction_id is not null and i.reward_day = reward_today
        and i.created_at >= offer.created_at and i.created_at < offer.expires_at
        and not exists (select 1 from dm_ad_rewards.premium_offers used where used.ad_id = i.id)
        order by i.created_at limit 1 for update;
      if proof.id is null then return '{"ok":true,"claimed":false}'::jsonb; end if;
      update dm_ad_rewards.premium_offers set ad_id = proof.id, reward_day = reward_today, redeemed_at = now_at
        where id = offer.id;
    end if;
    return '{"ok":true,"claimed":true}'::jsonb;
  end if;

  if p_op in ('search','invite') then
    if not public.dm_social_allowed(actor.id,'duels') then return '{"ok":false}'::jsonb; end if;
    if dm_private.sapan_remaining(actor.id) <= 0 then return fail_quota; end if;
    if p_op = 'invite' then
    select * into opponent from public.students s
      where lower(trim(s.username)) = lower(trim(p_data->>'target')) limit 1;
    if opponent.id is null or actor.id = opponent.id
      or public.dm_blocked(actor.id, opponent.id)
      or not public.dm_social_allowed(actor.id, 'duels')
      or not public.dm_social_allowed(opponent.id, 'duels') then
      return jsonb_build_object('ok', false, 'message', 'Bu oyuncuya davet gönderilemiyor.');
    end if;
    end if;
    if exists (
      select 1 from dm_private.sapan_matches m
      where m.state in ('invited','playing') and m.expires_at > now_at
        and (m.host_id in (actor.id, opponent.id) or m.guest_id in (actor.id, opponent.id))
    ) then
      return jsonb_build_object('ok', false, 'message', 'Bir Sapan Düellosu veya daveti zaten açık.');
    end if;
    if p_op = 'search' then
      select m.* into match from dm_private.sapan_matches m
        where m.is_quick and m.state = 'invited' and m.expires_at > now_at
          and m.host_id <> actor.id and not actor.id = any(m.declined_by)
          and not public.dm_blocked(m.host_id, actor.id) and public.dm_social_allowed(m.host_id, 'duels')
        order by m.expires_at desc limit 1;
    end if;
    if match.id is null then
      if exists (select 1 from dm_private.sapan_matches m where m.host_id = actor.id
          and m.created_at > now_at - interval '4 seconds') then
        return jsonb_build_object('ok',false,'message','Yeni bir davet için birkaç saniye bekle.');
      end if;
      insert into dm_private.sapan_matches (host_id, guest_id, is_quick, expires_at)
        values (actor.id, opponent.id, p_op = 'search',
          now_at + case when p_op = 'search' then interval '15 seconds' else interval '30 seconds' end)
        returning * into match;
    end if;
  elsif p_op = 'inbox' then
    select m.* into match from dm_private.sapan_matches m
      where m.expires_at > now_at
        and m.state in ('invited','playing')
        and (actor.id in (m.host_id, m.guest_id) or (m.is_quick and m.state = 'invited'
          and not actor.id = any(m.declined_by) and not public.dm_blocked(m.host_id, actor.id)))
        and (m.guest_id is null or (not public.dm_blocked(m.host_id, m.guest_id)
          and public.dm_social_allowed(m.guest_id, 'duels')))
        and public.dm_social_allowed(m.host_id, 'duels') and public.dm_social_allowed(actor.id, 'duels')
      order by (m.state = 'playing') desc, (m.guest_id = actor.id) desc nulls last, m.expires_at desc limit 1;
    if match.id is null then return jsonb_build_object('ok', true); end if;
  else
    select m.* into match from dm_private.sapan_matches m
      where m.id = p_id and (actor.id in (m.host_id, m.guest_id) or
        (m.is_quick and m.state = 'invited' and m.expires_at > now_at and p_op in ('accept','reject')
          and not actor.id = any(m.declined_by) and not public.dm_blocked(m.host_id, actor.id)
          and public.dm_social_allowed(actor.id,'duels'))) for update;
    if match.id is null then return jsonb_build_object('ok', false); end if;
    if match.state in ('invited','playing') and (
      match.expires_at <= now_at
      or not public.dm_social_allowed(match.host_id, 'duels')
      or (match.guest_id is not null and (public.dm_blocked(match.host_id, match.guest_id)
        or not public.dm_social_allowed(match.guest_id, 'duels')))
    ) then
      update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
    end if;

    is_host := actor.id = match.host_id;
    is_turn := is_host = (match.turn % 2 = 0);
    score_side := case when is_host then 'host' else 'guest' end;
    if p_op = 'reject' and match.state = 'invited' and not is_host then
      if match.is_quick then
        update dm_private.sapan_matches set declined_by = array_append(declined_by,actor.id) where id = match.id;
        return '{"ok":true}'::jsonb;
      end if;
      update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
    elsif p_op = 'cancel' and actor.id in (match.host_id, match.guest_id) and match.state in ('invited','playing') then
      update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
    elsif p_op = 'accept' and match.state = 'invited' and not is_host then
      if dm_private.sapan_remaining(actor.id) <= 0 then return fail_quota; end if;
      if dm_private.sapan_remaining(match.host_id) <= 0 then
        return jsonb_build_object('ok',false,'message','Rakibinin oyun hakkı kalmadı.');
      end if;
      if exists (select 1 from dm_private.sapan_matches m where m.id <> match.id
        and m.expires_at > now_at and m.state in ('invited','playing') and actor.id in (m.host_id,m.guest_id)) then
        return jsonb_build_object('ok',false,'message','Önce açık Sapan Düellosu davetini kapat.');
      end if;
      update dm_private.sapan_matches set state = 'playing', guest_id = actor.id, started_at = now_at,
        turn_deadline = now_at + interval '10 seconds', expires_at = now_at + interval '90 seconds'
        where id = match.id returning * into match;
    elsif match.state = 'playing' and match.shot is null and match.turn_deadline <= now_at then
      update dm_private.sapan_matches set turn = turn + 1,
        state = case when turn = 9 then 'finished' else 'playing' end,
        turn_deadline = now_at + interval '10 seconds', expires_at = now_at + interval '90 seconds'
        where id = match.id returning * into match;
    elsif match.state = 'playing' and p_op in ('shot','score') then
      if p_data->>'turn' is distinct from match.turn::text then
        return jsonb_build_object('ok', false, 'message', 'Atış sırası değişti.');
      end if;
      if p_op = 'shot' and is_turn and match.shot is null then
        if coalesce(p_data->>'dx','') !~ '^-?[0-9]{1,3}$' or coalesce(p_data->>'dy','') !~ '^-?[0-9]{1,3}$' then
          return jsonb_build_object('ok', false);
        end if;
        dx := (p_data->>'dx')::integer;
        dy := (p_data->>'dy')::integer;
        if dx * dx + dy * dy not between 22 * 22 and 125 * 125 then
          return jsonb_build_object('ok', false, 'message', 'Sapanı çekip tekrar atış yap.');
        end if;
        update dm_private.sapan_matches
          set shot = jsonb_build_object('dx',dx,'dy',dy), expires_at = now_at + interval '90 seconds'
          where id = match.id returning * into match;
      elsif p_op = 'score' and match.shot is not null and not (match.shot_scores ? score_side) then
        if coalesce(p_data->>'xp','') !~ '^[0-9]{1,2}$' then
          return jsonb_build_object('ok', false);
        end if;
        score := (p_data->>'xp')::integer;
        if score not in (0,3,5,6,8,11) then return jsonb_build_object('ok', false); end if;
        other_score := (match.shot_scores->>(case when is_host then 'guest' else 'host' end))::integer;
        if other_score is null then
          update dm_private.sapan_matches set shot_scores = shot_scores || jsonb_build_object(score_side, score)
            where id = match.id returning * into match;
        elsif other_score <> score then
          update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
        else
          update dm_private.sapan_matches
            set host_score = host_score + case when turn % 2 = 0 then score else 0 end,
                guest_score = guest_score + case when turn % 2 = 1 then score else 0 end,
                state = case when turn = 9 then 'finished' else 'playing' end,
                turn = turn + 1, shot = null, shot_scores = '{}'::jsonb,
                turn_deadline = now_at + interval '10 seconds', expires_at = now_at + interval '90 seconds'
            where id = match.id returning * into match;
        end if;
      end if;
    end if;
  end if;

  is_host := actor.id = match.host_id;
  select * into opponent from public.students s
    where s.id = case when is_host then match.guest_id else match.host_id end;
  return jsonb_build_object('ok', true, 'match', jsonb_build_object(
    'id', match.id, 'state', match.state, 'host', is_host, 'opponent', opponent.username, 'quick', match.is_quick,
    'turnMs', greatest(0, extract(epoch from (match.turn_deadline - now_at)) * 1000)::integer,
    'remainingMs', greatest(0, extract(epoch from (match.expires_at - now_at)) * 1000)::integer,
    'myXP', case when is_host then match.host_score else match.guest_score end,
    'theirXP', case when is_host then match.guest_score else match.host_score end,
    'turn', match.turn, 'seed', match.seed, 'shot', match.shot,
    'scored', match.shot_scores ? (case when is_host then 'host' else 'guest' end)
  ));
end $$;
revoke all on function public.dm_sapan_duel(text,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.dm_sapan_duel(text,text,uuid,jsonb) to anon, authenticated;

alter table dm_private.social_push_events drop constraint social_push_events_kind_check;
alter table dm_private.social_push_events add constraint social_push_events_kind_check check(kind in ('follow','duel','race','sapan'));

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
  elsif tg_table_name='sapan_matches' then
    if new.state<>'invited' or new.is_quick or new.guest_id is null then return new; end if;
    v_actor:=new.host_id; v_recipient:=new.guest_id; v_kind:='sapan';
  else
    if new.event_type<>'takip' or new.target_student_id is null or new.payload ? 'event_id' then return new; end if;
    v_actor:=new.student_id; v_recipient:=new.target_student_id; v_kind:='follow';
  end if;

  if not exists(select 1 from public.dm_push_tokens where student_id=v_recipient)
    or not dm_private.social_push_allowed(v_actor,v_recipient,case when v_kind in ('race','sapan') then 'duel' else v_kind end) then return new; end if;

  perform pg_advisory_xact_lock(hashtextextended('social-push:'||v_actor||':'||case when v_kind in ('race','sapan') then 'duel' else v_kind end,0));
  if exists(select 1 from dm_private.social_push_events e where e.actor=v_actor and (e.kind=v_kind or v_kind in ('duel','race','sapan') and e.kind in ('duel','race','sapan'))
    and e.recipient=v_recipient and e.created_at>=now()-case when v_kind='follow' then interval '24 hours' else interval '1 minute' end)
    or (select count(*) from dm_private.social_push_events e where e.actor=v_actor and (e.kind=v_kind or v_kind in ('duel','race','sapan') and e.kind in ('duel','race','sapan'))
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
  if not found or not dm_private.social_push_allowed(event.actor,event.recipient,case when event.kind in ('race','sapan') then 'duel' else event.kind end) then return null; end if;

  if event.kind='duel' then
    if not exists(select 1 from public.dm_live_duels d where d.id=event.source_id and d.status='searching'
      and d.host_id=event.actor and d.target_id=event.recipient and d.created_at>now()-interval '28 seconds') then return null; end if;
  elsif event.kind='race' then
    if not exists(select 1 from public.dm_word_races d where d.id=event.source_id and d.state='seeking'
      and d.host_id=event.actor and d.target_id=event.recipient and d.created_at>now()-interval '28 seconds') then return null; end if;
  elsif event.kind='sapan' then
    if not exists(select 1 from dm_private.sapan_matches m where m.id=event.source_id and m.state='invited'
      and m.host_id=event.actor and m.guest_id=event.recipient and m.expires_at>now()) then return null; end if;
  elsif not exists(select 1 from public.feed_events f where f.id=event.source_id and f.event_type='takip'
    and f.student_id=event.actor and f.target_student_id=event.recipient) then return null; end if;

  return jsonb_build_object('kind',event.kind,'recipient',event.recipient,
    'duelId', case when event.kind in ('duel','race','sapan') then event.source_id end,
    'expiresAt', case when event.kind in ('duel','race','sapan') then event.created_at+interval '30 seconds' end);
end $function$;

grant select on dm_private.sapan_matches to service_role;
create trigger dm_push_sapan after insert on dm_private.sapan_matches
for each row execute function dm_private.queue_social_push();
