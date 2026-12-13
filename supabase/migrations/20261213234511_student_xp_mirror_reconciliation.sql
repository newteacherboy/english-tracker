-- Keep the legacy student XP column synchronized with the server-owned wallet.
-- Never reduce existing balances or credit the wallet a second time.
create or replace function dm_private.sync_student_xp_mirror()
returns integer language plpgsql set search_path='' as $fn$
declare n integer;
begin
 with candidates as (
  select s.id,(e.value->>'totalXp')::numeric as xp
  from public.students s
  join public.extra_data e on e.student_id=s.id and e.key_name='yo'
  where s.status='approved' and s.role='student' and s.frozen_at is null
    and s.username<>'dijimedu_demo'
    and not exists(select 1 from public.teacher_portal_guests g where g.student_id=s.id)
    and jsonb_typeof(e.value->'totalXp')='number'
    and coalesce(s.xp,0)<(e.value->>'totalXp')::numeric
  order by s.id for update of s skip locked
 )
 update public.students s set xp=greatest(coalesce(s.xp,0),c.xp)
 from candidates c where s.id=c.id and coalesce(s.xp,0)<c.xp;
 get diagnostics n=row_count;
 return n;
end;
$fn$;
revoke all on function dm_private.sync_student_xp_mirror() from public,anon,authenticated;
grant execute on function dm_private.sync_student_xp_mirror() to service_role;
select cron.schedule('dm_student_xp_mirror_sync','*/5 * * * *',$job$select dm_private.sync_student_xp_mirror();$job$);
