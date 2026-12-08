alter table dm_private.sapan_matches
  add column if not exists host_round integer not null default 0 check (host_round between 0 and 5),
  add column if not exists guest_round integer not null default 0 check (guest_round between 0 and 5);

create or replace function dm_private.dm_sapan_duel(p_token text, p_op text, p_id uuid default null, p_data jsonb default '{}')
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
  cur_round integer;
  req_round integer;
  score integer;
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

    if match.state = 'invited' and (
      match.expires_at <= now_at
      or not public.dm_social_allowed(match.host_id, 'duels')
      or (match.guest_id is not null and (public.dm_blocked(match.host_id, match.guest_id)
        or not public.dm_social_allowed(match.guest_id, 'duels')))
    ) then
      update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
    elsif match.state = 'playing' and (
      not public.dm_social_allowed(match.host_id, 'duels')
      or (match.guest_id is not null and (public.dm_blocked(match.host_id, match.guest_id)
        or not public.dm_social_allowed(match.guest_id, 'duels')))
    ) then
      update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
    elsif match.state = 'playing' and match.expires_at <= now_at then
      update dm_private.sapan_matches
        set state = case when host_round > 0 or guest_round > 0 then 'finished' else 'cancelled' end
        where id = match.id returning * into match;
    end if;

    is_host := actor.id = match.host_id;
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
      update dm_private.sapan_matches
        set state = 'playing', guest_id = actor.id, started_at = now_at,
            host_round = 0, guest_round = 0, host_score = 0, guest_score = 0,
            turn_deadline = now_at + interval '120 seconds', expires_at = now_at + interval '120 seconds'
        where id = match.id returning * into match;
    elsif match.state = 'playing' and p_op = 'round' then
      cur_round := case when is_host then match.host_round else match.guest_round end;
      if coalesce(p_data->>'round','') !~ '^[0-4]$' or coalesce(p_data->>'xp','') !~ '^[0-9]{1,2}$' then
        return jsonb_build_object('ok', false);
      end if;
      req_round := (p_data->>'round')::integer;
      score := (p_data->>'xp')::integer;
      if score not in (0,3,5,6,8,11) then return jsonb_build_object('ok', false); end if;
      if req_round = cur_round and cur_round < 5 then
        if is_host then
          update dm_private.sapan_matches
            set host_score = host_score + score,
                host_round = host_round + 1,
                state = case when host_round + 1 >= 5 and guest_round >= 5 then 'finished' else 'playing' end,
                expires_at = greatest(expires_at, now_at + interval '45 seconds')
            where id = match.id returning * into match;
        else
          update dm_private.sapan_matches
            set guest_score = guest_score + score,
                guest_round = guest_round + 1,
                state = case when host_round >= 5 and guest_round + 1 >= 5 then 'finished' else 'playing' end,
                expires_at = greatest(expires_at, now_at + interval '45 seconds')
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
    'simultaneous', true,
    'myRound', case when is_host then match.host_round else match.guest_round end,
    'theirRound', case when is_host then match.guest_round else match.host_round end,
    'turnMs', greatest(0, extract(epoch from (match.turn_deadline - now_at)) * 1000)::integer,
    'remainingMs', greatest(0, extract(epoch from (match.expires_at - now_at)) * 1000)::integer,
    'myXP', case when is_host then match.host_score else match.guest_score end,
    'theirXP', case when is_host then match.guest_score else match.host_score end,
    'turn', match.turn, 'seed', match.seed, 'shot', null, 'scored', false
  ));
end $$;
revoke all on function dm_private.dm_sapan_duel(text,text,uuid,jsonb) from public, anon, authenticated;
