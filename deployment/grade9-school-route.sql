begin;
-- Grade 9 school route: preserve legacy group/chest semantics, append only the new class.
CREATE OR REPLACE FUNCTION dm_private.progress_wb_refresh()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 perform pg_advisory_xact_lock(hashtext('dm_progress_wb_cache'));
 delete from dm_private.progress_wb_units where true;
 insert into dm_private.progress_wb_units(class_no,unit_no,parts)
  select class_no,unit_no,ceil(count(distinct lower(btrim(english)))/(case when class_no=9 then 5.0 else 4.0 end))::int from public.word_bank where active and class_no is not null and unit_no is not null group by class_no,unit_no;
 delete from dm_private.progress_wb_groups where true;
 insert into dm_private.progress_wb_groups(grp,group_stops)
  select b,(select coalesce(jsonb_agg(stop_no order by class_no, mixed, unit_no, part),'[]') from (
   select w.class_no,w.unit_no,part,part>ceil(w.word_count/(case when w.class_no=9 then 5.0 else 4.0 end))::int mixed,200000+w.class_no*10000+w.unit_no*100+50+part stop_no from (
    select class_no,unit_no,count(distinct lower(btrim(english))) word_count
    from public.word_bank where active and (class_no between b*2+1 and b*2+2 or (b=3 and class_no=9)) and unit_no>0 and btrim(coalesce(english,''))<>'' and btrim(coalesce(turkish,''))<>'' group by class_no,unit_no
   ) w cross join lateral generate_series(1,ceil(w.word_count/(case when w.class_no=9 then 5.0 else 4.0 end))::int * case when w.class_no in (1,3,7,8) then 2 else 1 end) part
    where not (w.class_no<>9 and w.word_count>1 and w.word_count%4=1 and part=ceil(w.word_count/(case when w.class_no=9 then 5.0 else 4.0 end))::int)
  ) sections) from generate_series(0,3) b;

end $function$
;
CREATE OR REPLACE FUNCTION public.dm_progress_context(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v jsonb;
  l int;
  preserved_arr int[];
  done_arr int[];
  done jsonb;
  units jsonb := '[]';
  comp jsonb := '[]';
  group_stops jsonb;
  group_arr int[];
  b int;
  n int;
  cnt int;
  lessons jsonb;
  ready boolean;
  ch jsonb := '{}';
  cl int;
  cid text;
  feed boolean;
  claimed_chests text[];
  u0_arr int[];
begin
  select value into v from public.extra_data where student_id = actor and key_name = 'yo';
  v := coalesce(v, '{}');
  l := public.dm_student_level(coalesce((v->>'totalXp')::numeric, 0));

  select coalesce(array_agg(distinct stop_no order by stop_no), '{}'::int[])
    into preserved_arr
  from (
    select (x->>'stop')::int as stop_no
    from dm_private.parkur_xp_seed_for(actor) p
    cross join lateral jsonb_array_elements(p.completed_stops) x
    union
    select c.level_no
    from public.level_completions c
    where c.student_id = actor
      and c.mode = 'buyu'
      and (c.level_no between 1000 and 1999 or c.level_no between 210000 and 299999)
  ) preserved;

  done_arr := preserved_arr;

  for b in 0..3 loop
    select coalesce(g.group_stops, '[]'::jsonb) into group_stops
    from dm_private.progress_wb_groups g where g.grp = b;
    group_stops := coalesce(group_stops, '[]'::jsonb);

    select coalesce(array_agg((x.value)::text::int), '{}'::int[]) into group_arr
    from jsonb_array_elements(group_stops) x;

    if b = 0 then
      u0_arr := group_arr;
    end if;

    select coalesce(array_agg(distinct s order by s), '{}'::int[]) into done_arr
    from (
      select unnest(done_arr) as s
      union
      select gs as s
      from unnest(group_arr) as gs
      where gs<290000 and (
        ((gs/100)*100 + (((gs%100) - 51)/3) + 1) = any(preserved_arr)
        or (
          (gs % 100) between 51 and 53
          and (1000 + ((gs - 200000)/10000)*100 + ((gs - 200000)%10000)/100) = any(preserved_arr)
        )
      )
      and exists (
        select 1 from dm_private.progress_wb_units u
        where u.class_no = ((gs - 200000)/10000)
          and u.unit_no = ((gs - 200000)%10000)/100
          and ((gs % 100) - 50) <= u.parts
      )
    ) expanded;

    units := units || jsonb_build_array(group_stops);
    select count(*) into n from unnest(group_arr) gs where gs<290000;
    select count(*) into cnt from unnest(group_arr) gs where gs<290000 and gs = any(done_arr);
    comp := comp || jsonb_build_array(n > 0 and cnt = n);
  end loop;

  done := coalesce(to_jsonb(done_arr), '[]'::jsonb);
  feed := coalesce(array_length(u0_arr, 1), 0) >= 2
          and u0_arr[1] = any(done_arr)
          and u0_arr[2] = any(done_arr);

  with successes as materialized (
    select distinct upper(p.level) as level, p.category, p.topic_name
    from public.lesson_progress p
    where p.student_id = actor and p.test_success and upper(p.level) in ('A1','A2','B1')
  ), completion as (
    select upper(t.level) as level, bool_and(p.level is not null) as done
    from public.lesson_topics t
    left join successes p
      on p.level = upper(t.level) and p.category = t.category and p.topic_name = t.topic_name
    where t.active and upper(t.level) in ('A1','A2','B1')
    group by upper(t.level)
  )
  select jsonb_build_object(
    'A1', true,
    'A2', coalesce(bool_or(completion.done) filter (where level = 'A1'), false),
    'B1', coalesce(bool_or(completion.done) filter (where level = 'A2'), false),
    'B2', coalesce(bool_or(completion.done) filter (where level = 'B1'), false)
  ) into lessons from completion;

  select coalesce(array_agg(reward_key), '{}'::text[]) into claimed_chests
  from public.dm_progress_rewards
  where student_id = actor and kind = 'chest'
    and reward_key = any(array['bronze','silver','gold','crystal','legend']);

  for b in 0..4 loop
    cid := (array['bronze','silver','gold','crystal','legend'])[b+1];
    cl := (array[5,14,24,34,40])[b+1];
    ready := l >= cl;
    if b = 0 then
      ready := ready
               and coalesce(array_length(u0_arr, 1), 0) >= 3
               and u0_arr[1] = any(done_arr)
               and u0_arr[2] = any(done_arr)
               and u0_arr[3] = any(done_arr);
    elsif b = 1 then
      select count(*) into cnt from unnest(u0_arr) gs where gs = any(done_arr);
      ready := ready and cnt >= ceil(coalesce(array_length(u0_arr, 1), 0) / 2.0) and cnt > 0;
    else
      for n in 0..b-1 loop
        ready := ready and (comp->>n)::boolean;
      end loop;
    end if;
    ch := jsonb_set(ch, array[cid], to_jsonb(
      case
        when cid = any(claimed_chests) then 'claimed'
        when ready then 'ready'
        else 'locked'
      end
    ));
  end loop;

  return jsonb_build_object(
    'levelEarlyAccess', public.dm_level_early_access(actor),
    'level', l,
    'feed', feed,
    'done', done,
    'units', units,
    'complete', comp,
    'lessons', lessons,
    'chests', ch,
    'owned', coalesce(v#>'{karakter,sahip}', '[]'),
    'yo', v
  );
end;
$function$
;
select dm_private.progress_wb_refresh();
commit;
