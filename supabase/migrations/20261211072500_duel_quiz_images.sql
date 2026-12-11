-- English labels use the same order as the original Turkish options, including the answer index.
create function dm_private.duel_quiz_english_options(pick jsonb, en text[], tr text[]) returns jsonb
language sql immutable set search_path = '' as $$
 select jsonb_agg(en[array_position(tr, option_text)] order by ordinality)
 from jsonb_array_elements_text(pick->'o') with ordinality as o(option_text, ordinality)
$$;

revoke all on function dm_private.duel_quiz_english_options(jsonb,text[],text[])
 from public, anon, authenticated;

CREATE OR REPLACE FUNCTION dm_private.duel_questions(g integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare en text[]; tr text[]; ph_en text[]; n int; q jsonb:='[]'::jsonb; pick jsonb; tf boolean;
 words text[]; idx int; target text; sentence text; i int; used_blank int:=0; slot int; cand int[]; base int; lim int;
begin
 g:=greatest(1,least(10,coalesce(g,5)));
 select array_agg(x.en),array_agg(x.tr) into en,tr from (
  select b.en,b.tr from (
   select distinct on (lower(a.tr)) a.en,a.tr from (
    select distinct on (lower(trim(w.english))) trim(w.english) en,trim(w.turkish) tr
    from public.word_bank w where w.active and w.class_no between greatest(1,g-1) and g
     and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$' and nullif(trim(w.turkish),'') is not null and length(trim(w.turkish))<=28
    order by lower(trim(w.english)),w.id) a
   order by lower(a.tr),a.en) b
  order by random() limit 44) x;
 if coalesce(cardinality(en),0)<40 then
  select array_agg(x.en),array_agg(x.tr) into en,tr from (
   select b.en,b.tr from (
    select distinct on (lower(a.tr)) a.en,a.tr from (
     select distinct on (lower(trim(w.english))) trim(w.english) en,trim(w.turkish) tr
     from public.word_bank w where w.active and w.class_no between greatest(1,g-2) and least(case when g=10 then 10 else 9 end,g+1)
      and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$' and nullif(trim(w.turkish),'') is not null and length(trim(w.turkish))<=28
     order by lower(trim(w.english)),w.id) a
    order by lower(a.tr),a.en) b
   order by random() limit 44) x;
 end if;
 if coalesce(cardinality(en),0)<40 then
  select array_agg(x.en),array_agg(x.tr) into en,tr from (
   select b.en,b.tr from (
    select distinct on (lower(a.tr)) a.en,a.tr from (
     select distinct on (lower(trim(w.english))) trim(w.english) en,trim(w.turkish) tr
     from public.word_bank w where w.active and w.class_no between 1 and greatest(9,g)
      and trim(w.english) ~ '^[A-Za-z][A-Za-z''-]{1,20}$' and nullif(trim(w.turkish),'') is not null and length(trim(w.turkish))<=28
     order by lower(trim(w.english)),w.id) a
    order by lower(a.tr),a.en) b
   order by random() limit 44) x;
 end if;
 n:=coalesce(cardinality(en),0);
 if n<40 then raise exception 'Düello için yeterli kelime yok.'; end if;
 select array_agg(x.e) into ph_en from (
  select trim(w.english) e from public.word_bank w where w.active
   and w.class_no between greatest(1,g-1) and greatest(2,g)
   and array_length(regexp_split_to_array(trim(w.english),'\s+'),1) between 3 and 9
   and trim(w.english) ~ '[A-Za-z]{3,}' and trim(w.english) !~ '(\.\.|…)'
  order by random() limit 10) x;

 -- Kelime indeksleri soru başına ayrıdır, çakışmaz (en fazla 36 kelime kullanılır).
 for slot in 1..10 loop
  if slot in (1,6) then -- Anlamı ne?
   base:=case slot when 1 then 1 else 19 end;
   pick:=dm_private.duel_pick(tr[base],array[tr[base+1],tr[base+2],tr[base+3]]);
   q:=q||(jsonb_build_object('t','meaning','p',en[base],'lim',10,
      'imageOptions',dm_private.duel_quiz_english_options(pick,en,tr))||pick);
  elsif slot in (2,7) then -- İngilizcesi ne?
   base:=case slot when 2 then 5 else 23 end;
   pick:=dm_private.duel_pick(en[base],array[en[base+1],en[base+2],en[base+3]]);
   q:=q||(jsonb_build_object('t','reverse','p',tr[base],'lim',10)||pick);
  elsif slot in (4,8) then -- Doğru mu yanlış mı?
   base:=case slot when 4 then 13 else 27 end;
   tf:=random()<.5;
   q:=q||jsonb_build_object('t','tf','p',en[base]||' = '||case when tf then tr[base] else tr[base+1] end,'o',jsonb_build_array('Doğru','Yanlış'),'a',case when tf then 0 else 1 end,'lim',6);
  elsif slot=5 then -- Doğru eşi bul
   pick:=dm_private.duel_pick(en[15]||' = '||tr[15],array[en[16]||' = '||tr[17],en[17]||' = '||tr[18],en[18]||' = '||tr[16]]);
   q:=q||(jsonb_build_object('t','pair','p','Hangisi doğru eşleşme?','lim',10)||pick);
  else -- 3, 9: boşluk; 10: final (cümle yoksa anlam sorusu)
   base:=case slot when 3 then 9 when 9 then 29 else 33 end;
   lim:=case when slot=10 then 12 else 10 end;
   sentence:=null;target:=null;
   for i in 1..coalesce(cardinality(ph_en),0) loop
    if i<=used_blank then continue; end if;
    words:=regexp_split_to_array(ph_en[i],'\s+');
    select array_agg(k) into cand from generate_subscripts(words,1) k
     where regexp_replace(words[k],'[^A-Za-z'']','','g') ~ '^[A-Za-z]{3,}$';
    if coalesce(cardinality(cand),0)=0 then continue; end if;
    idx:=cand[1+floor(random()*cardinality(cand))::int];
    target:=regexp_replace(words[idx],'[^A-Za-z'']','','g');
    if exists(select 1 from unnest(array[en[base],en[base+1],en[base+2]]) d where lower(d)=lower(target)) then continue; end if;
    words[idx]:=regexp_replace(words[idx],'[A-Za-z'']+','___');
    sentence:=array_to_string(words,' ');
    used_blank:=i;
    exit;
   end loop;
   if sentence is null then
    pick:=dm_private.duel_pick(tr[base],array[tr[base+1],tr[base+2],tr[base+3]]);
    q:=q||(jsonb_build_object('t',case when slot=10 then 'final' else 'meaning' end,'p',en[base],'lim',lim,
      'ask','meaning','imageOptions',dm_private.duel_quiz_english_options(pick,en,tr))||pick);
   else
    pick:=dm_private.duel_pick(lower(target),array[lower(en[base]),lower(en[base+1]),lower(en[base+2])]);
    q:=q||(jsonb_build_object('t',case when slot=10 then 'final' else 'blank' end,'p',sentence,'lim',12,'ask','blank')||pick);
   end if;
  end if;
 end loop;
 return q;
end $function$;

-- Only images decoded by both clients during the VS countdown can appear in a live match.
alter table public.dm_live_duels
 add column host_quiz_images integer check (host_quiz_images between 0 and 1023),
 add column guest_quiz_images integer check (guest_quiz_images between 0 and 1023);

create function public.dm_duel_quiz_images(p_token text, p_duel uuid, p_ready integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 actor public.students;
 duel public.dm_live_duels;
 frozen boolean;
begin
 actor := dm_private.duel_session(p_token);
 if actor.id is null then return jsonb_build_object('ok',false); end if;

 select * into duel from public.dm_live_duels
 where id = p_duel and actor.id in (host_id,guest_id) and mode = 'classic'
   and status = 'matched' and not vs_papi
 for update;
 if duel.id is null then return jsonb_build_object('ok',false); end if;

 -- The existing match begins six seconds after matched_at. Leave two seconds to read the result.
 frozen := clock_timestamp() >= duel.matched_at + interval '4 seconds';
 if not frozen and p_ready between 0 and 1023 then
  update public.dm_live_duels
  set host_quiz_images = case when actor.id = host_id then coalesce(host_quiz_images,p_ready) else host_quiz_images end,
      guest_quiz_images = case when actor.id = guest_id then coalesce(guest_quiz_images,p_ready) else guest_quiz_images end
  where id = duel.id returning * into duel;
 end if;

 frozen := frozen or (duel.host_quiz_images is not null and duel.guest_quiz_images is not null);
 return jsonb_build_object('ok',true,'ready',frozen,'images',
   case when frozen then coalesce(duel.host_quiz_images,0) & coalesce(duel.guest_quiz_images,0) else 0 end);
end $$;

revoke all on function public.dm_duel_quiz_images(text,uuid,integer) from public;
grant execute on function public.dm_duel_quiz_images(text,uuid,integer) to anon, authenticated, service_role;
