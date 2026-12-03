create table public.dm_teacher_change_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  current_teacher_id uuid references public.teachers(id) on delete set null,
  target_teacher_id uuid not null references public.teachers(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  created_at timestamptz not null default now()
);
create unique index dm_teacher_change_one_pending
  on public.dm_teacher_change_requests(student_id) where status = 'pending';
create index dm_teacher_change_inbox
  on public.dm_teacher_change_requests(target_teacher_id, created_at) where status = 'pending';
create index dm_teacher_change_student_history
  on public.dm_teacher_change_requests(student_id, created_at desc);
alter table public.dm_teacher_change_requests enable row level security;
revoke all on public.dm_teacher_change_requests from public, anon, authenticated;
grant select on public.dm_teacher_change_requests to service_role;

create function public.dm_request_teacher_change(p_student uuid, p_code text)
returns text language plpgsql set search_path = '' as $$
declare
  learner public.students%rowtype;
  target uuid;
begin
  select * into learner from public.students where id = p_student for update;
  if not found or learner.teacher_id is null or learner.role is distinct from 'student' or learner.status is distinct from 'approved' or learner.frozen_at is not null then
    return 'unavailable';
  end if;
  if exists (select 1 from public.dm_teacher_change_requests
      where student_id = p_student and status = 'pending') then
    return 'pending';
  end if;
  select id into target from public.teachers
    where upper(invite_code) = p_code and active is true and frozen_at is null;
  if target is null then return 'invalid_code'; end if;
  if target = learner.teacher_id then return 'same_teacher'; end if;
  insert into public.dm_teacher_change_requests(student_id,current_teacher_id,target_teacher_id)
    values (p_student,learner.teacher_id,target);
  return 'pending';
end;
$$;

create function public.dm_decide_teacher_change(p_request uuid, p_actor uuid, p_decision text)
returns text language plpgsql set search_path = '' as $$
declare
  change public.dm_teacher_change_requests%rowtype;
begin
  if p_decision not in ('approved','rejected','cancelled') or p_decision is null then return 'unavailable'; end if;
  select * into change from public.dm_teacher_change_requests where id = p_request
    and case when p_decision = 'cancelled' then student_id = p_actor else target_teacher_id = p_actor end
    for update;
  if not found then return 'unavailable'; end if;
  if change.status <> 'pending' then
    if change.status = p_decision then return change.status; end if;
    return 'unavailable';
  end if;

  if p_decision = 'approved' then
    perform 1 from public.teachers where id = p_actor and active is true and frozen_at is null for share;
    if not found then return 'unavailable'; end if;
    update public.students set teacher_id = p_actor, branch = null
      where id = change.student_id and teacher_id = change.current_teacher_id
        and role = 'student' and status = 'approved' and frozen_at is null;
    if not found then p_decision := 'cancelled'; end if;
  end if;
  update public.dm_teacher_change_requests set status = p_decision where id = change.id;
  return p_decision;
end;
$$;

revoke all on function public.dm_request_teacher_change(uuid,text),
  public.dm_decide_teacher_change(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.dm_request_teacher_change(uuid,text),
  public.dm_decide_teacher_change(uuid,uuid,text) to service_role;
grant insert, update on public.dm_teacher_change_requests to service_role;
