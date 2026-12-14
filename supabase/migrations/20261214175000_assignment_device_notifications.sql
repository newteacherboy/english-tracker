-- Keep the inbox and mobile push audience aligned with the student homework list.
create function dm_private.homework_matches(a public.assignments, s public.students)
returns boolean language sql stable set search_path = '' as $$
 select a.active and a.class_no = s.class_no
   and (case when a.payload ? 'assignedStudentIds' then
       jsonb_typeof(a.payload->'assignedStudentIds') = 'array' and (a.payload->'assignedStudentIds') ? s.id::text
     else coalesce(a.branch, '') = '' or dm_private.tr_ad(a.branch) = dm_private.tr_ad(s.branch) end)
   and (a.teacher_id is null or a.teacher_id = s.teacher_id
     or exists (select 1 from public.teachers t where t.id = a.teacher_id and t.is_admin and t.active))
   and (not (coalesce(a.payload->>'contentType', '') = 'worksheet' or a.payload @> '{"lessonBook":true}')
     or (a.teacher_id is not null and a.teacher_id = s.teacher_id))
   and (a.payload->>'contentType' is distinct from 'worksheet' or not (a.payload ? 'recipientIds')
     or (jsonb_typeof(a.payload->'recipientIds') = 'array' and (a.payload->'recipientIds') ? s.id::text))
$$;
revoke all on function dm_private.homework_matches(public.assignments,public.students) from public, anon, authenticated;

create or replace function dm_private.center_homework(s public.students)
returns setof public.assignments language sql stable set search_path = '' as $$
 select a.* from public.assignments a
 where a.active and a.kind = 'ders' and a.class_no = s.class_no
   and a.created_at >= now() - interval '30 days'
   and dm_private.homework_matches(a, s)
$$;

create table dm_private.homework_push_events (
 id uuid primary key default gen_random_uuid(),
 assignment_ids bigint[] not null,
 created_at timestamptz not null default now(),
 claimed_at timestamptz
);
alter table dm_private.homework_push_events enable row level security;
revoke all on dm_private.homework_push_events from public, anon, authenticated;

create function dm_private.enqueue_homework_push(p_ids bigint[]) returns bigint
language plpgsql set search_path = '' as $$
declare event_id uuid;
begin
 if coalesce(cardinality(p_ids), 0) = 0 then return null; end if;
 insert into dm_private.homework_push_events(assignment_ids) values (p_ids) returning id into event_id;
 return net.http_post(
  url := 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/push',
  body := jsonb_build_object('action', 'homeworkEvent', 'event', event_id),
  headers := '{"Content-Type":"application/json"}'::jsonb,
  timeout_milliseconds := 60000);
end $$;

create function dm_private.queue_homework_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 perform dm_private.enqueue_homework_push(array(select id::bigint from inserted_assignments
  where active and kind = 'ders' and (due_date is null or due_date >= (now() at time zone 'Europe/Istanbul')::date)));
 return null;
exception when others then
 raise log 'Unable to enqueue homework push: %', sqlstate;
 return null;
end $$;
revoke all on function dm_private.enqueue_homework_push(bigint[]),dm_private.queue_homework_push() from public, anon, authenticated;

create trigger dm_push_homework after insert on public.assignments
referencing new table as inserted_assignments
for each statement execute function dm_private.queue_homework_push();

create function public.dm_take_homework_push(p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare assignment_ids bigint[];
begin
 update dm_private.homework_push_events e set claimed_at = now()
 where e.id = p_event and e.claimed_at is null and e.created_at >= now() - interval '10 minutes'
 returning e.assignment_ids into assignment_ids;
 if not found then return null; end if;
 return coalesce((
  select jsonb_agg(jsonb_build_object('token', d.token, 'platform', d.platform, 'assignmentId', target.id))
  from public.dm_push_tokens d
  join public.students s on s.id = d.student_id
  cross join lateral (
   select a.id from public.assignments a where a.id = any(assignment_ids)
    and a.kind = 'ders' and dm_private.homework_matches(a, s)
    and (a.due_date is null or a.due_date >= (now() at time zone 'Europe/Istanbul')::date)
    and not exists (select 1 from public.assignment_status done where done.assignment_id = a.id and done.student_id = s.id)
   order by a.id desc limit 1
  ) target
  where s.status = 'approved' and s.role = 'student' and s.frozen_at is null
    and s.username <> 'dijimedu_demo' and coalesce(s.profile->>'teacher_portal_guest','') <> 'true'
    and s.username !~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$'
 ), '[]'::jsonb);
end $$;
revoke all on function public.dm_take_homework_push(uuid) from public, anon, authenticated;
grant execute on function public.dm_take_homework_push(uuid) to service_role;
select cron.schedule('dm-homework-push-cleanup','24 2 * * *',
 'delete from dm_private.homework_push_events where created_at < now() - interval ''2 days''');
notify pgrst, 'reload schema';
