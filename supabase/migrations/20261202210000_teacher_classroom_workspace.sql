create or replace function public.dm_class_limit(p_teacher uuid)
returns integer language sql stable set search_path to '' as $$
  select case public.dm_plan(p_teacher, 'teacher') when 'premium_pro' then null when 'pro' then 5 else 3 end
$$;

create or replace function public.dm_classroom_workspace(p_teacher uuid, p_class uuid, p_days integer default 7)
returns jsonb language plpgsql stable set search_path to '' as $$
declare
  report jsonb := public.dm_class_report(p_teacher, p_class, p_days);
  from_at timestamptz := (report->>'from')::timestamptz;
  to_at timestamptz := (report->>'to')::timestamptz;
  roster jsonb;
  results jsonb;
  games jsonb;
begin
  -- dm_class_report verifies ownership and enforces the requested period.
  with members as materialized (
    select s.id, s.points, s.created_at, x.value old
    from jsonb_array_elements(report->'students') x
    join public.students s on s.id = (x.value->>'id')::uuid
    where s.role = 'student' and s.profile->>'teacher_portal_guest' is distinct from 'true'
  ), event as materialized (
    select g.student_id,g.created_at at_time,greatest(g.correct_count,0)::bigint ok,greatest(g.wrong_count,0)::bigint bad,g.game_key game
    from public.game_scores g join members m on m.id=g.student_id where g.created_at >= from_at and g.created_at < to_at
    union all
    select l.student_id,l.created_at,least(greatest(l.first_correct,0),greatest(l.question_count,0)),
      greatest(l.question_count-greatest(l.first_correct,0),0),null
    from public.dm_lesson_fair_runs l join members m on m.id=l.student_id where l.created_at >= from_at and l.created_at < to_at
    union all
    select l.student_id,l.completed_at,0,0,null
    from public.lesson_progress l join members m on m.id=l.student_id where l.completed_at >= from_at and l.completed_at < to_at
    union all
    select p.student_id,p.created_at,case when p.correct then 1 else 0 end,case when p.correct then 0 else 1 end,null
    from public.dm_parkur_question_ledger p join members m on m.id=p.student_id
    where p.answered and p.created_at >= from_at and p.created_at < to_at
    union all
    select en.student_id,a.created_at,case when a.first_correct then 1 else 0 end,case when a.first_correct then 0 else 1 end,null
    from public.dm_thematic_enrollment en join members m on m.id=en.student_id
    join public.dm_thematic_first_answers a using(actor_key) where a.created_at >= from_at and a.created_at < to_at
  ), daily as (
    select student_id,(at_time at time zone 'Europe/Istanbul')::date as activity_day,max(at_time) as last_event,sum(ok) as ok,sum(bad) as bad
    from event group by 1,2
  ), performance as (
    select student_id,max(last_event) as last_activity,
      jsonb_agg(jsonb_build_object('date',activity_day,'correct',ok,'wrong',bad) order by activity_day) filter(where ok+bad>0) trend
    from daily group by student_id
  ), homework as materialized (
    select a.id,a.title,a.kind,a.due_date,a.created_at
    from public.assignments a
    where a.teacher_id=p_teacher and a.class_no=(report#>>'{class,classNo}')::integer
      and lower(btrim(coalesce(a.branch,'')))=lower(btrim(report#>>'{class,branch}'))
      and a.created_at < to_at
      and (a.created_at >= from_at or (a.due_date >= (from_at at time zone 'Europe/Istanbul')::date
        and a.due_date <= (to_at at time zone 'Europe/Istanbul')::date))
  ), homework_totals as (
    select m.id,count(*) expected,count(s.done_at) done
    from members m join homework h on (h.due_date is null or h.due_date >= (m.created_at at time zone 'Europe/Istanbul')::date)
    left join public.assignment_status s on s.assignment_id=h.id and s.student_id=m.id and s.done_at < to_at
    group by m.id
  ), game_errors as (
    select game,sum(bad) wrong,count(*) plays from event where game is not null group by game
    order by wrong desc,game limit 8
  )
  select
    coalesce((select jsonb_agg(m.old || jsonb_build_object(
      'points',coalesce(m.points,0),'joinedAt',m.created_at,'lastActivity',p.last_activity,'trend',coalesce(p.trend,'[]'::jsonb),
      'homeworkDone',coalesce(h.done,0),'homeworkExpected',coalesce(h.expected,0)) order by m.old->>'username')
    from members m left join performance p on p.student_id=m.id left join homework_totals h on h.id=m.id),'[]'::jsonb),
    jsonb_build_object('homeworkDone',coalesce((select sum(done) from homework_totals),0),
      'homeworkExpected',coalesce((select sum(expected) from homework_totals),0),
      'active',(select count(*) from performance)),
    coalesce((select jsonb_agg(jsonb_build_object('game',game,'wrong',wrong,'plays',plays) order by wrong desc,game) from game_errors),'[]'::jsonb)
  into roster,results,games;

  return report || jsonb_build_object('students',roster,'studentCount',jsonb_array_length(roster),
    'summary',(report->'summary') || results,'gameErrors',games);
end
$$;

create or replace function public.dm_classroom_student_evaluation(p_teacher uuid, p_class uuid, p_student uuid)
returns jsonb language plpgsql stable set search_path to '' as $$
declare
  history jsonb;
  placement jsonb;
begin
  if not exists (
    select 1 from public.dm_teacher_classes c join public.students s
      on s.teacher_id=c.teacher_id and s.class_no=c.class_no and lower(btrim(s.branch))=lower(btrim(c.branch))
    where c.id=p_class and c.teacher_id=p_teacher and c.archived_at is null and s.id=p_student
      and s.role='student' and s.status='approved' and s.frozen_at is null and s.profile->>'teacher_portal_guest' is distinct from 'true'
  ) then raise exception 'Bu öğrenci seçilen sınıfta bulunamadı.' using errcode='P0001'; end if;

  select coalesce(jsonb_agg(to_jsonb(r) order by r.report_date desc),'[]'::jsonb) into history from (
    select report_date,reading_score,writing_score,vocabulary_score,speaking_score,grammar_score,genel_score,exam_score
    from public.teacher_reports where student_id=p_student and (teacher_id=p_teacher or teacher_id is null)
    order by report_date desc,id limit 30
  ) r;

  select coalesce(jsonb_agg(e.value order by e.updated_at desc),'[]'::jsonb) into placement from public.extra_data e
  where e.student_id=p_student and e.key_name in ('placement_cefr_v2','placement_start_v1') and jsonb_typeof(e.value)='object';

  return jsonb_build_object('history',history,'placement',placement);
end
$$;

revoke all on function public.dm_classroom_workspace(uuid,uuid,integer),public.dm_classroom_student_evaluation(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.dm_classroom_workspace(uuid,uuid,integer),public.dm_classroom_student_evaluation(uuid,uuid,uuid) to service_role;
