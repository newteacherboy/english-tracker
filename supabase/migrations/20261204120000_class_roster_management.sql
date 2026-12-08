-- A class membership is the teacher/grade/branch tuple. Keep the student's grade and teacher.
create or replace function public.dm_class_roster(p_teacher uuid, p_class uuid, p_remove uuid[] default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  c public.dm_teacher_classes;
  affected integer;
begin
  select * into c from public.dm_teacher_classes
    where id=p_class and teacher_id=p_teacher and archived_at is null for share;
  if not found then raise exception 'Sınıf bulunamadı.'; end if;
  if p_remove is not null then
    if cardinality(p_remove) not between 1 and 75 then raise exception '1–75 öğrenci seçin.'; end if;
    update public.students set branch=null, updated_at=now()
      where teacher_id=p_teacher and class_no=c.class_no and lower(btrim(branch))=lower(btrim(c.branch))
        and status='approved' and role='student' and frozen_at is null and id=any(p_remove);
    get diagnostics affected=row_count;
    if affected<>cardinality(p_remove) then raise exception 'Sınıf listesi değişti. Listeyi yeniden açın.'; end if;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'username',s.username,
    'lastLogin',s.last_login_at,'createdByTeacher',exists(
      -- Bulk creation writes its audit entry and students at the same transaction timestamp.
      select 1 from public.audit_logs a where a.operation='teacher_students_create'
        and a.actor_role='teacher' and a.actor_id=p_teacher and a.created_at=s.created_at
    )) order by s.username) from public.students s where s.teacher_id=p_teacher and s.class_no=c.class_no
      and lower(btrim(s.branch))=lower(btrim(c.branch)) and s.role='student' and s.status='approved' and s.frozen_at is null),'[]'::jsonb);
end $$;
revoke all on function public.dm_class_roster(uuid,uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.dm_class_roster(uuid,uuid,uuid[]) to service_role;
