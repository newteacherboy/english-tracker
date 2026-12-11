-- Keep one independently randomized, disjoint question stream per rider inside the existing private duel payload.
alter table public.dm_live_duels drop constraint dm_live_duels_mode_check;
alter table public.dm_live_duels add constraint dm_live_duels_mode_check
  check (mode in ('classic','race','snow','fish','gallop'));

create function dm_private.duel_gallop_questions(g integer) returns jsonb
language sql volatile set search_path = '' as $$
  with candidates as (
    select distinct on (lower(trim(english))) trim(english) en, trim(turkish) tr, class_no
    from public.word_bank
    where active and class_no between 1 and 10
      and trim(english) ~ '^[A-Za-z][A-Za-z'' -]{1,24}$'
      and length(trim(turkish)) between 1 and 32
    order by lower(trim(english)), abs(class_no-g), id
  ), unique_words as (
    select distinct on (lower(tr)) en,tr,class_no from candidates
    order by lower(tr),abs(class_no-g),en
  ), selected as materialized (
    select en,tr from unique_words order by abs(class_no-g),random() limit 160
  ), pool as materialized (
    select en,tr from selected where (select count(*) from selected)>=24
    union all
    select pair->>0,pair->>1 from jsonb_array_elements($fallback$[["cat","kedi"],["dog","köpek"],["red","kırmızı"],["blue","mavi"],["one","bir"],["two","iki"],["sun","güneş"],["moon","ay"],["book","kitap"],["pen","kalem"],["apple","elma"],["ball","top"],["green","yeşil"],["yellow","sarı"],["milk","süt"],["water","su"],["hand","el"],["foot","ayak"],["nose","burun"],["ear","kulak"],["school","okul"],["chair","sandalye"],["table","masa"],["door","kapı"],["tall","uzun"],["short","kısa"],["garden","bahçe"],["rabbit","tavşan"],["turtle","kaplumbağa"],["train","tren"],["plane","uçak"],["rainy","yağmurlu"],["sunny","güneşli"],["morning","sabah"],["night","gece"],["family","aile"],["bridge","köprü"],["village","köy"],["kitchen","mutfak"],["museum","müze"],["nurse","hemşire"],["farmer","çiftçi"],["forest","orman"],["cloud","bulut"],["scarf","atkı"],["gloves","eldiven"],["map","harita"],["river","nehir"]]$fallback$::jsonb) pair
    where (select count(*) from selected)<24
  ), numbered as (
    select en,tr,row_number() over (order by random()) i,count(*) over () n from pool
  ), questions as (
    select i,n, jsonb_build_object('p',w.en,'lim',45,'a',array_position(options.choices,w.tr)-1,'o',options.choices) q
    from numbered w cross join lateral (
      select array_agg(tr order by random()) choices
      from (
        select w.tr
        union all
        select * from (select other.tr from pool other where other.tr<>w.tr order by random() limit 3) alternatives
      ) four
    ) options
  )
  select jsonb_agg(jsonb_build_object('h',host.q,'g',guest.q) order by host.i)
  from questions host join questions guest on guest.i=host.i+host.n/2
  where host.i<=host.n/2
$$;

create function dm_private.duel_gallop_deck(qs jsonb, host boolean) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(q->case when host then 'h' else 'g' end order by i),'[]'::jsonb)
  from jsonb_array_elements(qs) with ordinality d(q,i)
$$;

revoke all on function dm_private.duel_gallop_questions(integer),dm_private.duel_gallop_deck(jsonb,boolean)
  from public,anon,authenticated;

CREATE OR REPLACE FUNCTION dm_private.duel_arcade_questions(g integer, game text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 words jsonb;
 questions jsonb := '[]';
 word_count integer;
 pair jsonb;
 choices text[];
 option_count integer := case when game = 'fish' then 4 else 2 end;
 j integer;
 start_index integer;
 answer integer;
 i integer;
begin
 if game='gallop' then return dm_private.duel_gallop_questions(g); end if;
 select jsonb_agg(jsonb_build_array(en, tr) order by en) into words
 from (
   select distinct on (lower(tr)) en, tr
   from (
     select distinct on (lower(trim(english))) trim(english) en, trim(turkish) tr, class_no
     from public.word_bank
     where active and class_no between greatest(1,g-1) and least(10,g+1)
       and trim(english) ~ '^[A-Za-z][A-Za-z'' -]{1,24}$'
       and length(trim(turkish)) between 1 and 28
     order by lower(trim(english)), abs(class_no - g), id
   ) unique_en
   order by lower(tr), abs(class_no - g), en
 ) unique_tr;
 if coalesce(jsonb_array_length(words), 0) < 4 then
   words := '[["hello","merhaba"],["book","kitap"],["blue","mavi"],["apple","elma"],["bird","kuş"],["tree","ağaç"]]';
 end if;
 select jsonb_agg(value order by random()) into words from jsonb_array_elements(words);
 word_count := jsonb_array_length(words);
 for i in 0..79 loop
   pair := words->(i % word_count);
   answer := floor(random() * option_count)::integer;
   choices := array[]::text[];
   start_index := floor(random() * (word_count - 1))::integer;
   for j in 0..option_count-1 loop
     if j = answer then
       choices := array_append(choices, pair->>case when game = 'fish' then 0 else 1 end);
     else
       choices := array_append(choices, words->((i + 1 + (start_index % (word_count-1))) % word_count)
         ->>case when game = 'fish' then 0 else 1 end);
       start_index := start_index + 1;
     end if;
   end loop;
   questions := questions || jsonb_build_object('p', pair->>case when game = 'fish' then 1 else 0 end,
     'lim', 45, 'a', answer, 'o', choices);
 end loop;
 return questions;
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
 if d.status = 'finished' then return d; end if;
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
 if d.mode not in ('snow','fish','gallop') and with_questions and d.status in ('matched', 'finished') then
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

CREATE OR REPLACE FUNCTION public.dm_duel_live_search(p_token text, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.students; rights jsonb; d public.dm_live_duels; g int; lvl int;
 v_mode text := case when p_mode in ('race','snow','fish','gallop') then p_mode else 'classic' end;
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
 values('live', v_mode, s.id, g, s.username, lvl, (case when v_mode in ('snow','fish','gallop') then dm_private.duel_arcade_questions(g, v_mode) else dm_private.duel_questions(g) end)) returning * into d;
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
 v_mode text := case when p_mode in ('race','snow','fish','gallop') then p_mode else 'classic' end;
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
 values('live', v_mode, s.id, t.id, g, s.username, lvl, (case when v_mode in ('snow','fish','gallop') then dm_private.duel_arcade_questions(g, v_mode) else dm_private.duel_questions(g) end)) returning * into d;
 return dm_private.duel_view(d, s.id) || jsonb_build_object('broadcast', true, 'level', lvl, 'target', t.username);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_papi_start(p_token text, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.students; rights jsonb; d public.dm_live_duels; g int; qs jsonb;
 v_mode text := case when p_mode in ('race','snow','fish','gallop') then p_mode else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 perform 1 from public.students where id = s.id for update;
 rights := dm_private.duel_rights(s.id);
 if (rights#>>'{papi,remaining}')::int <= 0 then
  return jsonb_build_object('ok', false, 'paywall', true, 'kind', 'papi', 'message', 'Bugünkü 2 ücretsiz Papi düellonu kullandın.') || rights;
 end if;
 g := greatest(1, least(8, coalesce(s.selected_class, s.class_no, 5)));
 qs := (case when v_mode in ('snow','fish','gallop') then dm_private.duel_arcade_questions(g, v_mode) else dm_private.duel_questions(g) end);
 insert into public.dm_live_duels(kind, mode, status, host_id, vs_papi, grade, host_name, host_level, questions, papi_answers, matched_at)
 values('papi', v_mode, 'matched', s.id, true, g, s.username, dm_private.duel_level(s.id), qs, case when v_mode not in ('snow','fish','gallop') then dm_private.duel_papi_answers(qs) end, now()) returning * into d;
 return dm_private.duel_view(d, s.id, true);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_team_duel_start(p_token text, p_ticket uuid, p_kind text, p_target text, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.students; result jsonb; run_key uuid;
 v_mode text := case when p_mode in ('race','snow','fish','gallop') then p_mode else 'classic' end;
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
 if d.mode in ('snow','fish','gallop') then return jsonb_build_object('ok',false,'message','Cevaplar maç sırasında gönderilir.'); end if;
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
 if d.status = 'matched' and d.mode in ('snow','fish','gallop') then return public.dm_duel_arcade_play(p_token, p_duel); end if;
 if d.status='matched' and d.mode not in ('snow','fish','gallop') and d.matched_at<=now()-interval '240 seconds' then d:=dm_private.duel_settle(d); end if;
 return dm_private.duel_view(d,s.id);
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
 update public.dm_live_duels set status='matched',vs_papi=true,matched_at=now(),papi_answers=case when d.mode not in ('snow','fish','gallop') then dm_private.duel_papi_answers(d.questions) end,
  hold_id=null,hold_name=null,hold_until=null,hold_ad=false
 where id=d.id returning * into d;
 return dm_private.duel_view(d,s.id,true);
end $function$;

CREATE OR REPLACE FUNCTION public.dm_duel_arcade_play(p_token text, p_duel uuid, p_index integer DEFAULT NULL::integer, p_choice integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 my_deck := case when duel.mode='gallop' then dm_private.duel_gallop_deck(duel.questions,host) else duel.questions end;
 their_deck := case when duel.mode='gallop' then dm_private.duel_gallop_deck(duel.questions,not host) else duel.questions end;
 starts_at := duel.matched_at + case when duel.vs_papi then interval '3 seconds' else interval '6 seconds' end;
 current_at := clock_timestamp();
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
