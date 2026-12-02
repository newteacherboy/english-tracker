create or replace function public.dm_classroom_assessments(p_teacher uuid, p_class uuid)
returns jsonb language plpgsql stable set search_path to '' as $$
declare
  result jsonb;
  classroom public.dm_teacher_classes;
begin
  select * into classroom from public.dm_teacher_classes
  where id=p_class and teacher_id=p_teacher and archived_at is null;
  if not found then raise exception 'Sınıf bulunamadı.' using errcode='P0001'; end if;

  with members as materialized (
    select id from public.students where teacher_id=p_teacher and class_no=classroom.class_no
      and lower(btrim(branch))=lower(btrim(classroom.branch)) and role='student' and status='approved'
      and frozen_at is null and profile->>'teacher_portal_guest' is distinct from 'true'
  ), results as (
    select distinct on (r.student_id) r.student_id,r.report_date,r.exam_score
    from public.teacher_reports r join members m on m.id=r.student_id
    where (r.teacher_id=p_teacher or r.teacher_id is null) and r.exam_score is not null
    order by r.student_id,r.report_date desc,r.id
  ), rubrics as (
    select distinct on (r.student_id) r.student_id,r.report_date,r.genel_score
    from public.teacher_reports r join members m on m.id=r.student_id
    where (r.teacher_id=p_teacher or r.teacher_id is null) and r.genel_score is not null
    order by r.student_id,r.report_date desc,r.id
  ), placements as (
    select distinct on (e.student_id) e.student_id,e.value->>'level' level,e.value->>'completedAt' completed
    from public.extra_data e join members m on m.id=e.student_id
    where e.key_name in ('placement_cefr_v2','placement_start_v1') and jsonb_typeof(e.value)='object'
    order by e.student_id,e.updated_at desc,e.key_name
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'studentId',m.id,'exam',r.exam_score,'examDate',r.report_date,
    'rubric',b.genel_score,'rubricDate',b.report_date,'level',p.level,'placementDate',p.completed
  ) order by m.id),'[]'::jsonb) into result
  from members m left join results r on r.student_id=m.id
    left join rubrics b on b.student_id=m.id left join placements p on p.student_id=m.id;
  return result;
end
$$;
revoke all on function public.dm_classroom_assessments(uuid,uuid) from public,anon,authenticated;
grant execute on function public.dm_classroom_assessments(uuid,uuid) to service_role;
