-- Keep final singleton school-route stops in sync with the v9 curriculum.
-- Preserve the existing group order, grade 9/10 size, and mixed-review sections.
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
  select class_no,unit_no,ceil(count(distinct lower(btrim(english)))/(case when class_no in (9,10) then 5.0 else 4.0 end))::int from public.word_bank where active and class_no is not null and unit_no is not null group by class_no,unit_no;
 delete from dm_private.progress_wb_groups where true;
 insert into dm_private.progress_wb_groups(grp,group_stops)
  select b,(select coalesce(jsonb_agg(stop_no order by class_no, mixed, unit_no, part),'[]') from (
   select w.class_no,w.unit_no,part,part>ceil(w.word_count/(case when w.class_no in (9,10) then 5.0 else 4.0 end))::int mixed,200000+w.class_no*10000+w.unit_no*100+50+part stop_no from (
    select class_no,unit_no,count(distinct lower(btrim(english))) word_count
    from public.word_bank where active and (class_no between b*2+1 and b*2+2 or (b=3 and class_no in (9,10))) and unit_no>0 and btrim(coalesce(english,''))<>'' and btrim(coalesce(turkish,''))<>'' group by class_no,unit_no
   ) w cross join lateral generate_series(1,ceil(w.word_count/(case when w.class_no in (9,10) then 5.0 else 4.0 end))::int * case when w.class_no in (1,3,7,8) then 2 else 1 end) part
    -- School curriculum v9 pads the final short stop with review cards; keep its ID.
  ) sections) from generate_series(0,3) b;

end $function$;

SELECT dm_private.progress_wb_refresh();
