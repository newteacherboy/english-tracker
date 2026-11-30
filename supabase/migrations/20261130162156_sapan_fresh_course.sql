alter table dm_private.sapan_matches add column course jsonb;

create function dm_private.sapan_course() returns trigger
language plpgsql set search_path = '' as $course$
declare grade integer;
begin
 select greatest(1,least(8,coalesce(selected_class,class_no,5))) into grade from public.students where id=new.host_id;
 with recent as (
   select c->>'en' en from (
     select m.course from dm_private.sapan_matches m
     where m.host_id=new.host_id or m.guest_id=new.host_id
     order by m.created_at desc limit 6
   ) last_matches cross join lateral jsonb_array_elements(coalesce(last_matches.course,'[]')) c
 ), pool as (
   select distinct on (lower(trim(w.english)),lower(trim(w.turkish)))
     trim(w.english) en,trim(w.turkish) tr,
     abs(coalesce(w.class_no,grade)-grade) band
   from public.word_bank w where w.active
    and length(trim(w.english)) between 1 and 28 and length(trim(w.turkish)) between 1 and 28
   order by lower(trim(w.english)),lower(trim(w.turkish)),abs(coalesce(w.class_no,grade)-grade)
 ), picked as (
   select en,tr from pool order by exists(select 1 from recent r where lower(r.en)=lower(pool.en)),band,random() limit 24
 )
 select jsonb_agg(jsonb_build_object('en',en,'tr',tr) order by random()) into new.course from picked;
 return new;
end $course$;
revoke all on function dm_private.sapan_course() from public,anon,authenticated;
create trigger sapan_course before insert on dm_private.sapan_matches for each row execute function dm_private.sapan_course();

CREATE OR REPLACE FUNCTION public.dm_sapan_duel(p_token text, p_op text, p_id uuid DEFAULT NULL::uuid, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  result jsonb;
  reward jsonb;
begin
  result := dm_private.dm_sapan_duel(p_token, p_op, p_id, p_data);
  if result #>> '{match,state}' = 'finished'
    and (result #>> '{match,myXP}')::integer > (result #>> '{match,theirXP}')::integer then
    select jsonb_build_object('xp', r.xp, 'gold', r.gold, 'yo', coalesce(d.value, '{}'::jsonb))
      into reward
      from dm_private.sapan_matches m
      join public.dm_game_reward_runs r
        on r.student_id = case when m.host_score > m.guest_score then m.host_id else m.guest_id end
        and r.run_id = 'duel:' || m.id || ':sapan'
      left join public.extra_data d on d.student_id = r.student_id and d.key_name = 'yo'
      where m.id = (result #>> '{match,id}')::uuid;
    if reward is not null then
      result := jsonb_set(result, '{match,reward}', reward);
    end if;
  end if;
  if result #>> '{match,state}' in ('playing','finished') then
    result := jsonb_set(result, '{match,course}', coalesce(
      (select m.course from dm_private.sapan_matches m where m.id=(result#>>'{match,id}')::uuid), '[]'::jsonb));
  end if;
  return result;
end $function$
