-- Cümle Yarışı (online 1v1 + Papi + takım düellosu) modu desteği.
-- Mevcut hak havuzu (Free / Pro / Premium Pro), ödül (300 XP + 50 altın),
-- reklamla +1 hak / hold bekletme ve istatistik motoru birebir korunur.

alter table public.dm_live_duels
  add column if not exists mode text not null default 'classic'
  check (mode in ('classic', 'race'));

create index if not exists dm_live_duels_searching_mode_idx
  on public.dm_live_duels (mode, created_at)
  where status = 'searching' and kind = 'live';

create or replace function dm_private.duel_view(d public.dm_live_duels, actor uuid, with_questions boolean default false)
 returns jsonb
 language plpgsql
 stable
 set search_path to ''
as $function$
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
  'startAt', case when d.matched_at is not null and not d.vs_papi then d.matched_at + interval '6 seconds' end
 );
 if d.status = 'searching' and d.hold_id is not null and d.hold_until > now() then
  r := r || jsonb_build_object('hold', jsonb_build_object(
   'name', d.hold_name,
   'ad', d.hold_ad,
   'leftMs', greatest(0, floor(extract(epoch from (d.hold_until - now())) * 1000))::int,
   'adLeftMs', case when d.hold_ad then greatest(0, floor(extract(epoch from (d.hold_until - now() - interval '15 seconds')) * 1000))::int end
  ));
 end if;
 if with_questions and d.status in ('matched', 'finished') then
  r := r || jsonb_build_object('questions', d.questions, 'papi', case when d.vs_papi then d.papi_answers end);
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

-- Cümle Yarışı puanlaması: 8 doğru = bitiş çizgisi (finish).
-- Doğru: +100 + kalan_sn * 10, yanlış/süre dolumu: -40 (taban 0). Finish sonrası boş slotlar ceza vermez.
create or replace function dm_private.duel_race_score(qs jsonb, ans jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
 i int;
 n int := jsonb_array_length(qs);
 target int := least(8, greatest(1, jsonb_array_length(qs)));
 score int := 0;
 correct int := 0;
 ms bigint := 0;
 finish_ms bigint := null;
 q jsonb;
 a jsonb;
 lim int;
 t int;
 c_val int;
begin
 for i in 0..n-1 loop
  q := qs->i;
  a := ans->i;
  lim := (q->>'lim')::int * 1000;
  t := least(lim, greatest(0, coalesce((a->>'ms')::int, lim)));
  if finish_ms is not null then
   continue;
  end if;
  ms := ms + t;
  c_val := case when a is not null and (a->>'c') ~ '^-?[0-9]+$' then (a->>'c')::int else -1 end;
  if c_val >= 0 and c_val = (q->>'a')::int then
   correct := correct + 1;
   score := score + 100 + ceil(greatest(0, lim - t) / 1000.0)::int * 10;
   if correct >= target and finish_ms is null then
    finish_ms := ms;
   end if;
  else
   score := greatest(0, score - 40);
  end if;
 end loop;
 return jsonb_build_object(
  'score', score,
  'damage', score,
  'correct', correct,
  'ms', ms,
  'finishMs', finish_ms,
  'finished', finish_ms is not null,
  'target', target,
  'total', n
 );
end $$;

create or replace function dm_private.duel_settle(d public.dm_live_duels) returns public.dm_live_duels
language plpgsql set search_path = '' as $$
declare
 hs jsonb; gs jsonb;
 host_hp int; guest_hp int;
 res text; hr jsonb; gr jsonb; empty jsonb;
 h_fin boolean; g_fin boolean;
 h_fms bigint; g_fms bigint;
begin
 if d.status = 'finished' then return d; end if;
 select coalesce(jsonb_agg('{}'::jsonb), '[]'::jsonb) into empty from generate_series(1, jsonb_array_length(d.questions));

 if coalesce(d.mode, 'classic') = 'race' then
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
end $$;

-- Zero-downtime overload: eski 1-arg istemciler classic'e yönlenir, yeni 2-arg istemciler p_mode gönderir.
create or replace function public.dm_duel_live_search(p_token text, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 s public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
 v_mode text := case when p_mode = 'race' then 'race' else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id = s.id for update;
 update public.dm_live_duels set status = 'cancelled' where host_id = s.id and status = 'searching';
 rights := dm_private.duel_rights(s.id);
 if (rights#>>'{live,remaining}')::int <= 0 then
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
 values('live', v_mode, s.id, g, s.username, lvl, dm_private.duel_questions(g)) returning * into d;
 return dm_private.duel_view(d, s.id) || jsonb_build_object('broadcast', (rights->>'social')::boolean, 'level', lvl);
end $$;

create or replace function public.dm_duel_live_search(p_token text) returns jsonb
language sql security definer set search_path = '' as $$
 select public.dm_duel_live_search(p_token, 'classic');
$$;

create or replace function public.dm_duel_live_invite(p_token text, p_target text, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 s public.students; t public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
 v_mode text := case when p_mode = 'race' then 'race' else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 select * into t from public.students x where lower(trim(x.username)) = lower(trim(coalesce(p_target, ''))) limit 1;
 if t.id is null then return jsonb_build_object('ok', false, 'message', 'Bu oyuncu bulunamadı.'); end if;
 if t.id = s.id then return jsonb_build_object('ok', false, 'message', 'Kendinle düello yapamazsın.'); end if;
 perform 1 from public.students where id = s.id for update;
 update public.dm_live_duels set status = 'cancelled' where host_id = s.id and status = 'searching';
 rights := dm_private.duel_rights(s.id);
 if not (rights->>'social')::boolean then return jsonb_build_object('ok', false, 'message', 'Düellolar hesabında kapalı.'); end if;
 if public.dm_blocked(s.id, t.id) or not public.dm_social_allowed(t.id, 'duels') then
  return jsonb_build_object('ok', false, 'message', 'Bu oyuncuya şu an düello daveti gönderilemiyor.');
 end if;
 if (rights#>>'{live,remaining}')::int <= 0 then
  return jsonb_build_object('ok', false, 'paywall', true, 'kind', 'live',
   'message', case when v_mode = 'race' then 'Bugünkü ücretsiz Cümle Yarışı düello hakkını kullandın.' else 'Bugünkü ücretsiz Canlı Düello hakkını kullandın.' end) || rights;
 end if;
 lvl := dm_private.duel_level(s.id);
 g := greatest(1, least(8, coalesce(s.selected_class, s.class_no, 5)));
 insert into public.dm_live_duels(kind, mode, host_id, target_id, grade, host_name, host_level, questions)
 values('live', v_mode, s.id, t.id, g, s.username, lvl, dm_private.duel_questions(g)) returning * into d;
 return dm_private.duel_view(d, s.id) || jsonb_build_object('broadcast', true, 'level', lvl, 'target', t.username);
end $$;

create or replace function public.dm_duel_live_invite(p_token text, p_target text) returns jsonb
language sql security definer set search_path = '' as $$
 select public.dm_duel_live_invite(p_token, p_target, 'classic');
$$;

create or replace function public.dm_duel_papi_start(p_token text, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 s public.students; rights jsonb; d public.dm_live_duels; g int; qs jsonb;
 v_mode text := case when p_mode = 'race' then 'race' else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id = s.id for update;
 rights := dm_private.duel_rights(s.id);
 if (rights#>>'{papi,remaining}')::int <= 0 then
  return jsonb_build_object('ok', false, 'paywall', true, 'kind', 'papi', 'message', 'Bugünkü 2 ücretsiz Papi düellonu kullandın.') || rights;
 end if;
 g := greatest(1, least(8, coalesce(s.selected_class, s.class_no, 5)));
 qs := dm_private.duel_questions(g);
 insert into public.dm_live_duels(kind, mode, status, host_id, vs_papi, grade, host_name, host_level, questions, papi_answers, matched_at)
 values('papi', v_mode, 'matched', s.id, true, g, s.username, dm_private.duel_level(s.id), qs, dm_private.duel_papi_answers(qs), now()) returning * into d;
 return dm_private.duel_view(d, s.id, true);
end $$;

create or replace function public.dm_duel_papi_start(p_token text) returns jsonb
language sql security definer set search_path = '' as $$
 select public.dm_duel_papi_start(p_token, 'classic');
$$;

create or replace function public.dm_team_duel_start(p_token text, p_ticket uuid, p_kind text, p_target text, p_mode text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 s public.students; result jsonb; run_key uuid;
 v_mode text := case when p_mode = 'race' then 'race' else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 if not exists(select 1 from dm_private.team_tickets t where t.id = p_ticket and t.student_id = s.id and t.kind = 'duel'
  and t.used_at is null and t.expires_at > now()) then
  return jsonb_build_object('ok', false, 'message', 'Takımım ekranından yeniden başlat.');
 end if;
 case p_kind
  when 'live' then result := public.dm_duel_live_search(p_token, v_mode);
  when 'papi' then result := public.dm_duel_papi_start(p_token, v_mode);
  when 'invite' then result := public.dm_duel_live_invite(p_token, p_target, v_mode);
  else return jsonb_build_object('ok', false, 'message', 'Geçersiz düello türü.');
 end case;
 if result->>'id' is not null then
  run_key := (result->>'id')::uuid;
  if exists(select 1 from public.dm_live_duels d where d.id = run_key and ((d.host_id = s.id and d.created_at = transaction_timestamp()) or (d.guest_id = s.id and d.matched_at = transaction_timestamp()))) then
   perform dm_private.team_bind(s.id, p_ticket, 'duel', 'duel', run_key);
  end if;
 end if;
 return result;
end $$;

create or replace function public.dm_team_duel_start(p_token text, p_ticket uuid, p_kind text, p_target text default null)
returns jsonb language sql security definer set search_path = '' as $$
 select public.dm_team_duel_start(p_token, p_ticket, p_kind, p_target, 'classic');
$$;

create or replace function public.dm_duel_inbox(p_token text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare s public.students; d public.dm_live_duels;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false); end if;
 if not public.dm_social_allowed(s.id, 'duels') then return jsonb_build_object('ok', true); end if;
 select x.* into d
 from public.dm_live_duels x
 where x.status = 'searching' and x.kind = 'live'
  and x.created_at > now() - interval '15 seconds'
  and x.host_id <> s.id
  and (x.target_id is null or x.target_id = s.id)
  and (x.hold_until is null or x.hold_until <= now())
  and not public.dm_blocked(x.host_id, s.id)
  and public.dm_social_allowed(x.host_id, 'duels')
 order by (x.target_id is not null) desc, x.created_at desc
 limit 1;
 if d.id is null then return jsonb_build_object('ok', true); end if;
 return jsonb_build_object(
  'ok', true,
  'offer', jsonb_build_object(
   'id', d.id,
   'mode', coalesce(d.mode, 'classic'),
   'name', d.host_name,
   'level', d.host_level,
   'to', case when d.target_id is not null then s.username end,
   'leftMs', greatest(0, extract(epoch from (d.created_at + interval '15 seconds' - now())) * 1000)::int
  )
 );
end $function$;

create or replace function dm_private.center_live_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare is_race boolean := coalesce(new.mode, 'classic') = 'race';
begin
 if new.target_id is not null and new.target_id <> new.host_id and new.status = 'searching' and not new.vs_papi then
  perform dm_private.center_event(
   new.target_id,
   'invite:' || new.id,
   'canliDuelloDavet',
   case when is_race then 'Cümle Yarışı daveti' else 'Canlı düello daveti' end,
   coalesce(new.host_name, 'Bir arkadaşın') || case when is_race then ' seni Cümle Yarışı düellosuna davet etti!' else ' seni düelloya davet etti!' end,
   jsonb_build_object('duelId', new.id, 'opponent', new.host_name, 'mode', coalesce(new.mode, 'classic')),
   new.host_id
  );
 end if;
 return new;
 exception when others then raise warning 'center_live_invite: %', sqlstate; return new;
end $$;

revoke all on function dm_private.duel_race_score(jsonb, jsonb) from public, anon, authenticated;
revoke all on function dm_private.duel_view(public.dm_live_duels, uuid, boolean) from public, anon, authenticated;
revoke all on function dm_private.duel_settle(public.dm_live_duels) from public, anon, authenticated;

revoke all on function public.dm_duel_live_search(text, text) from public;
grant execute on function public.dm_duel_live_search(text, text) to anon, authenticated, service_role;

revoke all on function public.dm_duel_live_invite(text, text, text) from public;
grant execute on function public.dm_duel_live_invite(text, text, text) to anon, authenticated, service_role;

revoke all on function public.dm_duel_papi_start(text, text) from public;
grant execute on function public.dm_duel_papi_start(text, text) to anon, authenticated, service_role;

revoke all on function public.dm_team_duel_start(text, uuid, text, text, text) from public;
grant execute on function public.dm_team_duel_start(text, uuid, text, text, text) to anon, authenticated;

revoke all on function public.dm_duel_inbox(text) from public;
grant execute on function public.dm_duel_inbox(text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
