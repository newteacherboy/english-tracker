-- 5-second disconnect / leave forfeit across all live human-vs-human duels:
-- 1) public.dm_live_duels (classic, race, snow, fish, gallop, kafa)
-- 2) public.dm_word_races (Canlı Yarış)
-- 3) dm_private.sapan_matches (Sapan Düellosu)

alter table public.dm_live_duels
  add column if not exists host_seen_at timestamptz,
  add column if not exists guest_seen_at timestamptz,
  add column if not exists host_left_at timestamptz,
  add column if not exists guest_left_at timestamptz,
  add column if not exists forfeit_side text check (forfeit_side in ('host','guest'));

alter table public.dm_word_races
  add column if not exists host_seen_at timestamptz,
  add column if not exists guest_seen_at timestamptz,
  add column if not exists host_left_at timestamptz,
  add column if not exists guest_left_at timestamptz,
  add column if not exists forfeit_side text check (forfeit_side in ('host','guest'));

alter table dm_private.sapan_matches
  add column if not exists host_seen_at timestamptz,
  add column if not exists guest_seen_at timestamptz,
  add column if not exists host_left_at timestamptz,
  add column if not exists guest_left_at timestamptz,
  add column if not exists forfeit_side text check (forfeit_side in ('host','guest'));

-- ============================================================================
-- 1) public.dm_live_duels (classic, race, snow, fish, gallop, kafa)
-- ============================================================================

create or replace function dm_private.duel_settle(d public.dm_live_duels)
 returns public.dm_live_duels
 language plpgsql
 set search_path to ''
as $function$
declare
 hs jsonb; gs jsonb;
 host_hp int; guest_hp int;
 res text; hr jsonb; gr jsonb; empty jsonb;
 h_fin boolean; g_fin boolean;
 h_fms bigint; g_fms bigint;
begin
 if d.status = 'finished' then return d; end if;

 if d.mode = 'kafa' then
  hs := coalesce(d.host_answers->0, jsonb_build_object('goals', 0, 'conceded', 0, 'difference', 0));
  gs := coalesce(d.guest_answers->0, jsonb_build_object('goals', 0, 'conceded', 0, 'difference', 0));
  if d.forfeit_side = 'host' then res := 'guest';
  elsif d.forfeit_side = 'guest' then res := 'host';
  else
   res := case
    when ((hs->>'difference')::int, (hs->>'goals')::int) > ((gs->>'difference')::int, (gs->>'goals')::int) then 'host'
    when ((hs->>'difference')::int, (hs->>'goals')::int) < ((gs->>'difference')::int, (gs->>'goals')::int) then 'guest'
    else 'draw'
   end;
  end if;
  hr := case when res = 'host' then jsonb_build_object('xp', 300, 'gold', 50) else jsonb_build_object('xp', 0, 'gold', 0) end;
  gr := case when d.vs_papi or d.guest_id is null then jsonb_build_object('xp', 0, 'gold', 0)
             when res = 'guest' then jsonb_build_object('xp', 300, 'gold', 50)
             else jsonb_build_object('xp', 0, 'gold', 0) end;
  if (hr->>'xp')::int > 0 then perform dm_private.duel_award(d.host_id, d.id, 'host', (hr->>'xp')::int, (hr->>'gold')::int); end if;
  if (gr->>'xp')::int > 0 then perform dm_private.duel_award(d.guest_id, d.id, 'guest', (gr->>'xp')::int, (gr->>'gold')::int); end if;
  update public.dm_live_duels
  set status = 'finished',
      outcome = res,
      finished_at = now(),
      host_reward = hs || hr,
      guest_reward = gs || gr
  where id = d.id returning * into d;
  return d;
 end if;

 select coalesce(jsonb_agg('{}'::jsonb), '[]'::jsonb) into empty from generate_series(1, jsonb_array_length(d.questions));

 if d.mode in ('snow','fish','gallop') then
  hs := dm_private.duel_arcade_score(case when d.mode='gallop' then dm_private.duel_gallop_deck(d.questions,true) else d.questions end, d.host_answers);
  gs := dm_private.duel_arcade_score(case when d.mode='gallop' then dm_private.duel_gallop_deck(d.questions,false) else d.questions end, d.guest_answers);
  host_hp := greatest(0, 3 - (hs->>'errors')::int);
  guest_hp := greatest(0, 3 - (gs->>'errors')::int);
  res := case
   when d.forfeit_side = 'host' then 'guest'
   when d.forfeit_side = 'guest' then 'host'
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
   when d.forfeit_side = 'host' then 'guest'
   when d.forfeit_side = 'guest' then 'host'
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
   when d.forfeit_side = 'host' then 'guest'
   when d.forfeit_side = 'guest' then 'host'
   when host_hp > guest_hp then 'host'
   when guest_hp > host_hp then 'guest'
   when (hs->>'ms')::bigint < (gs->>'ms')::bigint then 'host'
   when (gs->>'ms')::bigint < (hs->>'ms')::bigint then 'guest'
   else 'draw'
  end;
 end if;

 hr := case
  when d.forfeit_side = 'host' then jsonb_build_object('xp', 0, 'gold', 0)
  when d.forfeit_side = 'guest' and res = 'host' then jsonb_build_object('xp', 300, 'gold', 50)
  when d.host_answers is null then jsonb_build_object('xp', 0, 'gold', 0)
  when res = 'host' then jsonb_build_object('xp', 300, 'gold', 50)
  when res = 'draw' then jsonb_build_object('xp', 150, 'gold', 0)
  else jsonb_build_object('xp', 0, 'gold', 0)
 end;
 gr := case
  when d.vs_papi or d.guest_id is null then jsonb_build_object('xp', 0, 'gold', 0)
  when d.forfeit_side = 'guest' then jsonb_build_object('xp', 0, 'gold', 0)
  when d.forfeit_side = 'host' and res = 'guest' then jsonb_build_object('xp', 300, 'gold', 50)
  when d.guest_answers is null then jsonb_build_object('xp', 0, 'gold', 0)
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

create or replace function dm_private.duel_check_forfeit(d public.dm_live_duels, actor uuid, now_at timestamptz default clock_timestamp())
 returns public.dm_live_duels
 language plpgsql
 set search_path to ''
as $function$
declare
 is_host boolean;
 opp_done boolean;
 opp_left timestamptz;
 opp_seen timestamptz;
 start_grace timestamptz;
begin
 if d.status <> 'matched' or d.vs_papi or d.guest_id is null or d.matched_at is null then
  return d;
 end if;
 is_host := d.host_id = actor;
 opp_done := case
  when d.mode in ('snow','fish','gallop') then false
  when is_host then d.guest_answers is not null
  else d.host_answers is not null
 end;
 if opp_done then return d; end if;

 opp_left := case when is_host then d.guest_left_at else d.host_left_at end;
 opp_seen := case when is_host then d.guest_seen_at else d.host_seen_at end;
 -- Give 8s after match creation before silent-heartbeat timeout kicks in,
 -- while explicit leave (pagehide / tab hide / quit) forfeits after 5s.
 start_grace := d.matched_at + interval '8 seconds';

 if (opp_left is not null and opp_left <= now_at - interval '5 seconds')
    or (now_at >= start_grace and coalesce(opp_seen, d.matched_at) <= now_at - interval '5 seconds') then
  update public.dm_live_duels
  set forfeit_side = case when is_host then 'guest' else 'host' end
  where id = d.id returning * into d;
  d := dm_private.duel_settle(d);
 end if;
 return d;
end $function$;
revoke all on function dm_private.duel_check_forfeit(public.dm_live_duels, uuid, timestamptz) from public, anon, authenticated;

create or replace function dm_private.duel_view(d public.dm_live_duels, actor uuid, with_questions boolean default false)
 returns jsonb
 language plpgsql
 stable
 set search_path to ''
as $function$
declare
 me text := case when d.host_id = actor then 'host' else 'guest' end;
 opp_left timestamptz := case when d.host_id = actor then d.guest_left_at else d.host_left_at end;
 opp_done boolean := case
  when d.mode in ('snow','fish','gallop') then false
  when d.host_id = actor then d.guest_answers is not null
  else d.host_answers is not null
 end;
 r jsonb; v jsonb;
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
  'startAt', case when d.matched_at is not null and (not d.vs_papi or d.mode in ('snow','fish','gallop')) then d.matched_at + case when d.vs_papi then interval '3 seconds' else interval '6 seconds' end end,
  'opponentAway', (d.status = 'matched' and not d.vs_papi and not opp_done and opp_left is not null),
  'forfeit', (d.forfeit_side is not null),
  'forfeitBy', case when d.forfeit_side is null then null when d.forfeit_side = me then 'me' else 'opponent' end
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
 if d.mode = 'kafa' then
  r := r || jsonb_build_object(
   'kafaMyDone', case when me = 'host' then d.host_answers is not null else d.guest_answers is not null end,
   'kafaTheirDone', case when me = 'host' then d.guest_answers is not null else d.host_answers is not null end
  );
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

create or replace function public.dm_duel_presence(p_token text, p_duel uuid, p_away boolean default false)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
 s public.students;
 d public.dm_live_duels;
 is_host boolean;
 my_done boolean;
 now_at timestamptz := clock_timestamp();
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 select * into d from public.dm_live_duels where id = p_duel and s.id in (host_id, guest_id) for update;
 if d.id is null then return jsonb_build_object('ok', false, 'message', 'Düello bulunamadı.'); end if;
 if d.status <> 'matched' or d.vs_papi then return dm_private.duel_view(d, s.id); end if;

 is_host := d.host_id = s.id;
 my_done := case
  when d.mode in ('snow','fish','gallop') then false
  when is_host then d.host_answers is not null
  else d.guest_answers is not null
 end;

 if p_away then
  -- A player who has already finished cannot forfeit by leaving the waiting screen.
  if not my_done then
   update public.dm_live_duels
   set host_left_at = case when is_host then coalesce(host_left_at, now_at) else host_left_at end,
       guest_left_at = case when not is_host then coalesce(guest_left_at, now_at) else guest_left_at end
   where id = d.id returning * into d;
  end if;
 else
  update public.dm_live_duels
  set host_seen_at = case when is_host then now_at else host_seen_at end,
      guest_seen_at = case when not is_host then now_at else guest_seen_at end,
      host_left_at = case when is_host then null else host_left_at end,
      guest_left_at = case when not is_host then null else guest_left_at end
  where id = d.id returning * into d;
  d := dm_private.duel_check_forfeit(d, s.id, now_at);
 end if;

 return dm_private.duel_view(d, s.id);
end $function$;
revoke all on function public.dm_duel_presence(text, uuid, boolean) from public;
grant execute on function public.dm_duel_presence(text, uuid, boolean) to anon, authenticated, service_role;

create or replace function public.dm_duel_finish(p_token text, p_duel uuid, p_answers jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.students; d public.dm_live_duels; side text; now_at timestamptz := clock_timestamp();
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if not dm_private.duel_valid_answers(p_answers) then return jsonb_build_object('ok',false,'message','Geçersiz düello sonucu.'); end if;
 select * into d from public.dm_live_duels where id=p_duel and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='finished' then return dm_private.duel_view(d,s.id); end if;
 if d.status<>'matched' then return jsonb_build_object('ok',false,'message','Düello başlamadı.'); end if;
 if jsonb_array_length(p_answers)<>jsonb_array_length(d.questions) then return jsonb_build_object('ok',false,'message','Geçersiz düello sonucu.'); end if;
 side := case when d.host_id=s.id then 'host' else 'guest' end;
 if side='host' then
  update public.dm_live_duels
  set host_answers = coalesce(host_answers, p_answers), host_seen_at = now_at, host_left_at = null
  where id=d.id returning * into d;
 else
  update public.dm_live_duels
  set guest_answers = coalesce(guest_answers, p_answers), guest_seen_at = now_at, guest_left_at = null
  where id=d.id returning * into d;
 end if;
 if d.vs_papi or (d.host_answers is not null and d.guest_answers is not null) then
  d := dm_private.duel_settle(d);
 else
  d := dm_private.duel_check_forfeit(d, s.id, now_at);
 end if;
 return dm_private.duel_view(d,s.id);
end $function$;

create or replace function public.dm_duel_result(p_token text, p_duel uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.students; d public.dm_live_duels; is_host boolean; now_at timestamptz := clock_timestamp();
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 select * into d from public.dm_live_duels where id=p_duel and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status = 'matched' and not d.vs_papi then
  is_host := d.host_id = s.id;
  update public.dm_live_duels
  set host_seen_at = case when is_host then now_at else host_seen_at end,
      guest_seen_at = case when not is_host then now_at else guest_seen_at end,
      host_left_at = case when is_host then null else host_left_at end,
      guest_left_at = case when not is_host then null else guest_left_at end
  where id = d.id returning * into d;
  d := dm_private.duel_check_forfeit(d, s.id, now_at);
  if d.status = 'finished' then return dm_private.duel_view(d, s.id); end if;
 end if;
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

create or replace function public.dm_duel_arcade_play(p_token text, p_duel uuid, p_index integer default null::integer, p_choice integer default null::integer)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
 student public.students;
 duel public.dm_live_duels;
 host boolean;
 starts_at timestamptz;
 current_at timestamptz;
 remaining integer;
 elapsed integer;
 mine jsonb;
 theirs jsonb;
 my_score jsonb;
 their_score jsonb;
 my_index integer;
 bot_index integer;
 question jsonb;
 my_deck jsonb;
 their_deck jsonb;
 revealed_index integer;
 correct boolean;
 bot_choice integer;
 entry jsonb;
begin
 student := dm_private.duel_session(p_token);
 select * into duel from public.dm_live_duels
 where id = p_duel and mode in ('snow','fish','gallop') and student.id in (host_id, guest_id) for update;
 if duel.id is null then return jsonb_build_object('ok', false, 'message', 'Düello bulunamadı.'); end if;
 if duel.status <> 'matched' then return dm_private.duel_view(duel, student.id); end if;

 host := duel.host_id = student.id;
 current_at := clock_timestamp();
 if not duel.vs_papi then
  update public.dm_live_duels
  set host_seen_at = case when host then current_at else host_seen_at end,
      guest_seen_at = case when not host then current_at else guest_seen_at end,
      host_left_at = case when host then null else host_left_at end,
      guest_left_at = case when not host then null else guest_left_at end
  where id = duel.id returning * into duel;
  duel := dm_private.duel_check_forfeit(duel, student.id, current_at);
  if duel.status = 'finished' then return dm_private.duel_view(duel, student.id); end if;
 end if;

 my_deck := case when duel.mode='gallop' then dm_private.duel_gallop_deck(duel.questions,host) else duel.questions end;
 their_deck := case when duel.mode='gallop' then dm_private.duel_gallop_deck(duel.questions,not host) else duel.questions end;
 starts_at := duel.matched_at + case when duel.vs_papi then interval '3 seconds' else interval '6 seconds' end;
 elapsed := floor(extract(epoch from current_at - starts_at) * 1000)::integer;
 remaining := least(45000, greatest(0, 45000 - elapsed));
 mine := coalesce(case when host then duel.host_answers else duel.guest_answers end, '[]');
 theirs := coalesce(case when host then duel.guest_answers else duel.host_answers end, '[]');
 my_index := jsonb_array_length(mine);
 if duel.vs_papi then
   bot_index := jsonb_array_length(theirs);
   their_score := dm_private.duel_arcade_score(their_deck, theirs);
   while (bot_index + 1) * 2800 <= least(elapsed, 45000) and (their_score->>'errors')::int < 3 and bot_index<jsonb_array_length(their_deck) loop
     question := their_deck->bot_index;
     bot_choice := (question->>'a')::int;
     if random() < 0.13 then bot_choice := (bot_choice + 1) % jsonb_array_length(question->'o'); end if;
     theirs := theirs || jsonb_build_object('c', bot_choice, 'ms', 2800);
     their_score := dm_private.duel_arcade_score(their_deck, theirs);
     bot_index := bot_index + 1;
   end loop;
   if bot_index <> jsonb_array_length(coalesce(duel.guest_answers, '[]')) then
     update public.dm_live_duels set guest_answers = theirs where id = duel.id returning * into duel;
   end if;
 end if;

 their_score := dm_private.duel_arcade_score(their_deck, theirs);
 if remaining = 0 or (their_score->>'errors')::int >= 3 then
   duel := dm_private.duel_settle(duel);
   return dm_private.duel_view(duel, student.id);
 end if;

 if elapsed >= 0 and p_index = my_index and p_choice between -1 and (case when duel.mode in ('fish','gallop') then 3 else 1 end)
    and (p_choice = -1 or (my_index < jsonb_array_length(my_deck)
      and elapsed >= coalesce((mine->-1->>'at')::int, -560) + 560)) then
   correct := p_choice = (my_deck->my_index->>'a')::int;
   entry := jsonb_build_object('c', p_choice, 'at', elapsed);
   mine := mine || entry;
   update public.dm_live_duels
   set host_answers = case when host then mine else host_answers end,
       guest_answers = case when host then guest_answers else mine end
   where id = duel.id returning * into duel;
   my_index := my_index + 1;
 elsif p_index = my_index - 1 and p_choice = (mine->-1->>'c')::int then
   correct := p_choice = (my_deck->p_index->>'a')::int;
 end if;
 if duel.mode='gallop' and correct is not null and p_choice>=0 then
   revealed_index := (my_deck->p_index->>'a')::int;
 end if;
 my_score := dm_private.duel_arcade_score(my_deck, mine);
 if (my_score->>'errors')::int >= 3 or mine->-1->>'c' = '-1' then
   duel := dm_private.duel_settle(duel);
   return dm_private.duel_view(duel, student.id) || jsonb_build_object('correct', correct, 'answerIndex', revealed_index);
 end if;

 return dm_private.duel_view(duel, student.id) || jsonb_build_object(
  'remainingMs', remaining, 'index', my_index, 'correct', correct,
  'myScore', my_score, 'theirScore', their_score, 'answerIndex', revealed_index,
  'question', case when elapsed >= 0 then (my_deck->my_index) - 'a' end
 );
end $function$;

create or replace function public.dm_kafa_duel_turn(p_token text, p_duel uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.students; d public.dm_live_duels; now_at timestamptz := clock_timestamp();
begin
 s := dm_private.duel_session(p_token);
 select * into d from public.dm_live_duels where id=p_duel and mode='kafa' and s.id in (host_id,guest_id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Düello bulunamadı.'); end if;
 if d.status='matched' and d.matched_at<=now()-interval '15 minutes' then
  update public.dm_live_duels set status='cancelled' where id=d.id returning * into d;
 end if;
 if d.status<>'matched' then return dm_private.duel_view(d,s.id); end if;
 update public.dm_live_duels set
  kafa_host_started_at=case when s.id=host_id then coalesce(kafa_host_started_at,now_at) else kafa_host_started_at end,
  kafa_guest_started_at=case when s.id=guest_id then coalesce(kafa_guest_started_at,now_at) else kafa_guest_started_at end,
  host_seen_at=case when s.id=host_id then now_at else host_seen_at end,
  guest_seen_at=case when s.id=guest_id then now_at else guest_seen_at end,
  host_left_at=case when s.id=host_id then null else host_left_at end,
  guest_left_at=case when s.id=guest_id then null else guest_left_at end
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id);
end $function$;

-- ============================================================================
-- 2) public.dm_word_races (Canlı Yarış)
-- ============================================================================

create or replace function dm_private.race_view(d public.dm_word_races, actor uuid)
 returns jsonb
 language plpgsql
 stable
 set search_path to ''
as $function$
declare
 host boolean := d.host_id = actor;
 me text := case when d.host_id = actor then 'host' else 'guest' end;
 them text;
 own_score jsonb;
 other_score jsonb;
 profile jsonb;
 opp_left timestamptz := case when host then d.guest_left_at else d.host_left_at end;
 opp_done boolean := case when host then d.guest_score is not null else d.host_score is not null end;
begin
 if d.mode='papi' then them:='Papi';
 else select username into them from public.students where id=case when host then d.guest_id else d.host_id end;
 end if;
 own_score:=case when host then d.host_score else d.guest_score end;
 other_score:=case when host then d.guest_score else d.host_score end;
 if d.state='finished' and d.award is not null and (host and d.winner='host' or not host and d.winner='guest') then
   select value into profile from public.extra_data where student_id=actor and key_name='yo';
 end if;
 return jsonb_build_object('ok',true,'id',d.id,'state',d.state,'mode',d.mode,'side',me,
    'opponent',them,'serverNow',statement_timestamp(),'startAt',d.start_at,
    'opponentAway',(d.state='running' and d.mode='live' and not opp_done and opp_left is not null),
    'forfeit',(d.forfeit_side is not null),
    'forfeitBy',case when d.forfeit_side is null then null when d.forfeit_side=me then 'me' else 'opponent' end,
    'inviteHold',case when host and d.state='seeking' and d.invite_hold_until is not null then
      jsonb_build_object('phase',case
        when d.invite_hold_ended or d.invite_hold_until<=statement_timestamp() then
          case when d.invite_ad_until is null then 'declined' else 'incomplete' end
        when d.invite_ad_until is null then 'accepted'
        when d.invite_ad_until>statement_timestamp() then 'advertising' else 'verifying' end,
      'name',(select username from public.students where id=d.target_id),
      'until',d.invite_hold_until,'adUntil',d.invite_ad_until) end,
    'deadline',d.created_at+(case when d.target_id is null then interval '15 seconds' else interval '30 seconds' end),
    'course',case when d.state='running' then d.course end,
    'papiLanes',case when d.state='running' and d.mode='papi' then d.papi_lanes end,
    'me',own_score,'them',other_score,
    'outcome',case when d.winner='draw' then 'draw' when host and d.winner='host' or not host and d.winner='guest' then 'win' when d.winner is not null then 'lose' end,
    'xp',case when profile is not null then 300 else 0 end,'gold',case when profile is not null then 50 else 0 end,'yo',profile);
end $function$;

create or replace function dm_private.race_settle_forfeit(d public.dm_word_races, forfeiter text)
 returns public.dm_word_races
 language plpgsql
 set search_path to ''
as $function$
declare hs jsonb; gs jsonb; picked text; prize jsonb;
begin
 if d.state = 'finished' then return d; end if;
 hs := coalesce(d.host_score, dm_private.race_score(d.course, null));
 gs := coalesce(d.guest_score, dm_private.race_score(d.course, null));
 picked := case when forfeiter = 'host' then 'guest' else 'host' end;
 if picked = 'host' then
   prize := dm_private.duel_award(d.host_id, d.id, 'race-host', 300, 50);
 elsif picked = 'guest' and d.guest_id is not null then
   prize := dm_private.duel_award(d.guest_id, d.id, 'race-guest', 300, 50);
 end if;
 update public.dm_word_races
 set state = 'finished',
     forfeit_side = forfeiter,
     host_score = hs,
     guest_score = gs,
     winner = picked,
     award = case when prize is not null then '{"xp":300,"gold":50}'::jsonb end
 where id = d.id returning * into d;
 return d;
end $function$;
revoke all on function dm_private.race_settle_forfeit(public.dm_word_races, text) from public, anon, authenticated;

create or replace function public.dm_word_race(p_token text, p_op text, p_race uuid default null::uuid, p_data jsonb default '{}'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.students; h public.students; target public.students; d public.dm_word_races;
 now_at timestamptz:=clock_timestamp(); game_mode text:=p_data->>'mode'; remaining int;
 offer dm_ad_rewards.premium_offers; proof dm_ad_rewards.intents; deck jsonb; lanes jsonb;
 hs jsonb; gs jsonb; picked text; prize jsonb; is_host boolean;
 opp_done boolean; opp_left timestamptz; opp_seen timestamptz; my_done boolean;
 today date:=(now_at at time zone 'Europe/Istanbul')::date;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if p_op='invite' then
   return jsonb_build_object('ok',true,'offer',dm_private.race_invite_offer(s.id,p_race));
 end if;
 if p_op='rights' then return jsonb_build_object('ok',true,'live',dm_private.race_remaining(s.id,'live'),'papi',dm_private.race_remaining(s.id,'papi')); end if;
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

 if p_op not in ('poll','cancel','finish','result','presence') then return jsonb_build_object('ok',false,'message','Geçersiz yarış işlemi.'); end if;
 select * into d from public.dm_word_races
 where id=p_race and (host_id=s.id or guest_id=s.id) for update;
 if d.id is null then return jsonb_build_object('ok',false,'message','Yarış bulunamadı.'); end if;
 is_host:=d.host_id=s.id;

 if p_op='cancel' and d.state='seeking' and d.host_id=s.id then
   update public.dm_word_races set state='cancelled' where id=d.id returning * into d;
   return dm_private.race_view(d,s.id);
 end if;
 if d.state<>'running' then return dm_private.race_view(d,s.id); end if;

 -- Explicit leave during a live race forfeits immediately; temporary away forfeits after 5 seconds.
 if d.mode='live' and d.guest_id is not null then
   my_done := case when is_host then d.host_score is not null else d.guest_score is not null end;
   if p_op='cancel' and not my_done then
     d := dm_private.race_settle_forfeit(d, case when is_host then 'host' else 'guest' end);
     return dm_private.race_view(d,s.id)-'course';
   elsif p_op='presence' and coalesce((p_data->>'away')::boolean, false) then
     if not my_done then
       update public.dm_word_races
       set host_left_at = case when is_host then coalesce(host_left_at, now_at) else host_left_at end,
           guest_left_at = case when not is_host then coalesce(guest_left_at, now_at) else guest_left_at end
       where id=d.id returning * into d;
     end if;
     return dm_private.race_view(d,s.id)-'course';
   else
     update public.dm_word_races
     set host_seen_at = case when is_host then now_at else host_seen_at end,
         guest_seen_at = case when not is_host then now_at else guest_seen_at end,
         host_left_at = case when is_host then null else host_left_at end,
         guest_left_at = case when not is_host then null else guest_left_at end
     where id=d.id returning * into d;

     opp_done := case when is_host then d.guest_score is not null else d.host_score is not null end;
     opp_left := case when is_host then d.guest_left_at else d.host_left_at end;
     opp_seen := case when is_host then d.guest_seen_at else d.host_seen_at end;
     if not opp_done and (
       (opp_left is not null and opp_left <= now_at - interval '5 seconds')
       or (now_at >= d.start_at + interval '6 seconds' and coalesce(opp_seen, d.start_at) <= now_at - interval '5 seconds')
     ) then
       d := dm_private.race_settle_forfeit(d, case when is_host then 'guest' else 'host' end);
       return dm_private.race_view(d,s.id)-'course';
     end if;
   end if;
 end if;

 if p_op='presence' then return dm_private.race_view(d,s.id)-'course'; end if;
 if now_at<d.start_at+interval '45 seconds' then
   if p_op='finish' then return jsonb_build_object('ok',false,'early',true,'message','Yarış henüz bitmedi.'); end if;
   return dm_private.race_view(d,s.id);
 end if;
 if p_op='poll' or p_op='cancel' then return dm_private.race_view(d,s.id); end if;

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
end $function$;

-- ============================================================================
-- 3) dm_private.sapan_matches (Sapan Düellosu)
-- ============================================================================

create or replace function dm_private.sapan_award_winner()
returns trigger language plpgsql set search_path = '' as $sapan_award$
declare
  winner_id uuid;
begin
  if new.forfeit_side = 'host' then
    winner_id := new.guest_id;
  elsif new.forfeit_side = 'guest' then
    winner_id := new.host_id;
  elsif new.host_score = new.guest_score then
    return new;
  else
    winner_id := case when new.host_score > new.guest_score then new.host_id else new.guest_id end;
  end if;
  if winner_id is null then return new; end if;

  insert into public.extra_data (student_id, key_name, value)
    select s.id, 'yo', jsonb_build_object('totalXp', s.xp, 'altin', s.gold)
    from public.students s where s.id = winner_id
    on conflict (student_id, key_name) do nothing;

  perform dm_private.duel_award(winner_id, new.id, 'sapan', 300, 50);
  return new;
end $sapan_award$;

create or replace function dm_private.dm_sapan_duel(p_token text, p_op text, p_id uuid default null, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor public.students;
  opponent public.students;
  match dm_private.sapan_matches;
  now_at timestamptz := clock_timestamp();
  reward_today date := (now() at time zone 'Europe/Istanbul')::date;
  offer dm_ad_rewards.premium_offers;
  proof dm_ad_rewards.intents;
  fail_quota constant jsonb := '{"ok":false,"paywall":true}'::jsonb;
  is_host boolean;
  cur_round integer;
  req_round integer;
  score integer;
  my_done boolean;
  opp_done boolean;
  opp_left timestamptz;
  opp_seen timestamptz;
  outcome text;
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
    elsif p_op = 'cancel' and actor.id in (match.host_id, match.guest_id) and match.state = 'invited' then
      update dm_private.sapan_matches set state = 'cancelled' where id = match.id returning * into match;
    elsif p_op = 'cancel' and actor.id in (match.host_id, match.guest_id) and match.state = 'playing' then
      -- Leaving mid-match forfeits immediately so the opponent wins.
      update dm_private.sapan_matches
        set forfeit_side = case when is_host then 'host' else 'guest' end,
            state = 'finished'
        where id = match.id returning * into match;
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
            host_seen_at = now_at, guest_seen_at = now_at,
            host_left_at = null, guest_left_at = null, forfeit_side = null,
            turn_deadline = now_at + interval '120 seconds', expires_at = now_at + interval '120 seconds'
        where id = match.id returning * into match;
    elsif match.state = 'playing' and p_op = 'presence' and coalesce((p_data->>'away')::boolean, false) then
      my_done := case when is_host then match.host_round >= 5 else match.guest_round >= 5 end;
      if not my_done then
        update dm_private.sapan_matches
          set host_left_at = case when is_host then coalesce(host_left_at, now_at) else host_left_at end,
              guest_left_at = case when not is_host then coalesce(guest_left_at, now_at) else guest_left_at end
          where id = match.id returning * into match;
      end if;
    elsif match.state = 'playing' then
      -- Refresh caller liveness on any active op (state, round, presence with away=false).
      update dm_private.sapan_matches
        set host_seen_at = case when is_host then now_at else host_seen_at end,
            guest_seen_at = case when not is_host then now_at else guest_seen_at end,
            host_left_at = case when is_host then null else host_left_at end,
            guest_left_at = case when not is_host then null else guest_left_at end
        where id = match.id returning * into match;

      if p_op = 'round' then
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

      -- Check if opponent left or stopped responding for 5 seconds while not finished.
      if match.state = 'playing' then
        opp_done := case when is_host then match.guest_round >= 5 else match.host_round >= 5 end;
        opp_left := case when is_host then match.guest_left_at else match.host_left_at end;
        opp_seen := case when is_host then match.guest_seen_at else match.host_seen_at end;
        if not opp_done and (
          (opp_left is not null and opp_left <= now_at - interval '5 seconds')
          or (now_at >= coalesce(match.started_at, match.created_at) + interval '8 seconds'
              and coalesce(opp_seen, match.started_at, match.created_at) <= now_at - interval '5 seconds')
        ) then
          update dm_private.sapan_matches
            set forfeit_side = case when is_host then 'guest' else 'host' end,
                state = 'finished'
            where id = match.id returning * into match;
        end if;
      end if;
    end if;
  end if;

  is_host := actor.id = match.host_id;
  opp_done := case when is_host then match.guest_round >= 5 else match.host_round >= 5 end;
  opp_left := case when is_host then match.guest_left_at else match.host_left_at end;
  if match.state = 'finished' then
    if match.forfeit_side = 'host' then outcome := case when is_host then 'lose' else 'win' end;
    elsif match.forfeit_side = 'guest' then outcome := case when is_host then 'win' else 'lose' end;
    elsif (case when is_host then match.host_score else match.guest_score end) > (case when is_host then match.guest_score else match.host_score end) then outcome := 'win';
    elsif match.host_score = match.guest_score then outcome := 'draw';
    else outcome := 'lose';
    end if;
  end if;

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
    'outcome', outcome,
    'opponentAway', (match.state = 'playing' and not opp_done and opp_left is not null),
    'forfeit', (match.forfeit_side is not null),
    'forfeitBy', case when match.forfeit_side is null then null when (match.forfeit_side = 'host') = is_host then 'me' else 'opponent' end,
    'turn', match.turn, 'seed', match.seed, 'shot', null, 'scored', false
  ));
end $$;
revoke all on function dm_private.dm_sapan_duel(text,text,uuid,jsonb) from public, anon, authenticated;

create or replace function public.dm_sapan_duel(p_token text, p_op text, p_id uuid default null, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $sapan_rpc$
declare
  result jsonb;
  reward jsonb;
begin
  result := dm_private.dm_sapan_duel(p_token, p_op, p_id, p_data);
  if result #>> '{match,state}' = 'finished'
    and (
      result #>> '{match,outcome}' = 'win'
      or (result #>> '{match,outcome}' is null and (result #>> '{match,myXP}')::integer > (result #>> '{match,theirXP}')::integer)
    ) then
    select jsonb_build_object('xp', r.xp, 'gold', r.gold, 'yo', coalesce(d.value, '{}'::jsonb))
      into reward
      from dm_private.sapan_matches m
      join public.dm_game_reward_runs r
        on r.student_id = case
          when m.forfeit_side = 'host' then m.guest_id
          when m.forfeit_side = 'guest' then m.host_id
          when m.host_score > m.guest_score then m.host_id
          else m.guest_id
        end
        and r.run_id = 'duel:' || m.id || ':sapan'
      left join public.extra_data d on d.student_id = r.student_id and d.key_name = 'yo'
      where m.id = (result #>> '{match,id}')::uuid;
    if reward is not null then
      result := jsonb_set(result, '{match,reward}', reward);
    end if;
  end if;
  return result;
end $sapan_rpc$;
revoke all on function public.dm_sapan_duel(text,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.dm_sapan_duel(text,text,uuid,jsonb) to anon, authenticated;
