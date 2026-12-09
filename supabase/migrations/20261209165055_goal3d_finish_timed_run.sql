create or replace function public.dm_goal3d_finish(p_actor uuid, p_run uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  active_run uuid;
begin
  perform 1
  from public.students
  where id = p_actor
    and status = 'approved'
    and role = 'student'
    and frozen_at is null
    and coalesce(profile->>'teacher_portal_guest', 'false') <> 'true'
  for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;

  select run_id into active_run
  from public.dm_goal3d_progress
  where student_id = p_actor
  for update;

  if active_run is not null and active_run is distinct from p_run then
    return jsonb_build_object('ok',false,'message','Bu tur başka bir oturumda değişti.');
  end if;

  if active_run is not null then
    update public.dm_goal3d_progress
    set run_id = null, question = null, last_question = null, last_reply = null
    where student_id = p_actor;
  end if;

  return public.dm_goal3d_play(p_actor, 'status');
end;
$$;
revoke all on function public.dm_goal3d_finish(uuid, uuid) from public, anon, authenticated;
grant execute on function public.dm_goal3d_finish(uuid, uuid) to service_role;
