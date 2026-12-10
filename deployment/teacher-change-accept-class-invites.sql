alter table public.dm_teacher_change_requests add column if not exists target_class_id uuid references public.dm_teacher_classes(id) on delete restrict;
create or replace function public.dm_request_teacher_change(p_student uuid,p_code text) returns text language plpgsql set search_path to '' as $$
declare
 learner public.students%rowtype;
 target uuid;
 cls public.dm_teacher_classes%rowtype;
 code text := upper(btrim(p_code));
begin
 select * into learner from public.students where id=p_student for update;
 if not found or learner.teacher_id is null or learner.role is distinct from 'student' or learner.status is distinct from 'approved' or learner.frozen_at is not null then return 'unavailable'; end if;
 if code is null or code !~ '^[A-Z0-9]{1,10}$' then return 'invalid_code'; end if;
 select c.* into cls from public.dm_teacher_classes c join public.teachers t on t.id=c.teacher_id where c.join_code=code and c.archived_at is null and t.active is true and t.frozen_at is null;
 if found then target:=cls.teacher_id;
 else select id into target from public.teachers where upper(invite_code)=code and active is true and frozen_at is null; end if;
 if target is null then return 'invalid_code'; end if;
 if target=learner.teacher_id then return 'same_teacher'; end if;
 if cls.id is not null and learner.class_no is distinct from cls.class_no then return 'class_mismatch'; end if;
 if exists(select 1 from public.dm_teacher_change_requests where student_id=p_student and status='pending') then return 'pending'; end if;
 insert into public.dm_teacher_change_requests(student_id,current_teacher_id,target_teacher_id,target_class_id) values(p_student,learner.teacher_id,target,cls.id);
 return 'pending';
end; $$;
create or replace function public.dm_decide_teacher_change(p_request uuid,p_actor uuid,p_decision text) returns text language plpgsql set search_path to '' as $$
declare
 change public.dm_teacher_change_requests%rowtype;
 cls public.dm_teacher_classes%rowtype;
begin
 if p_decision not in ('approved','rejected','cancelled') or p_decision is null then return 'unavailable'; end if;
 select * into change from public.dm_teacher_change_requests where id=p_request and case when p_decision='cancelled' then student_id=p_actor else target_teacher_id=p_actor end for update;
 if not found then return 'unavailable'; end if;
 if change.status<>'pending' then if change.status=p_decision then return change.status; end if; return 'unavailable'; end if;
 if p_decision='approved' then
  perform 1 from public.teachers where id=p_actor and active is true and frozen_at is null for share;
  if not found then return 'unavailable'; end if;
  if change.target_class_id is not null then
   select * into cls from public.dm_teacher_classes where id=change.target_class_id and teacher_id=p_actor and archived_at is null for share;
   if not found then return 'unavailable'; end if;
  end if;
  update public.students set teacher_id=p_actor,branch=cls.branch
   where id=change.student_id and teacher_id=change.current_teacher_id and role='student' and status='approved' and frozen_at is null and (change.target_class_id is null or class_no=cls.class_no);
  if not found then p_decision:='cancelled'; end if;
 end if;
 update public.dm_teacher_change_requests set status=p_decision where id=change.id;
 return p_decision;
end; $$;
revoke execute on function public.dm_request_teacher_change(uuid,text),public.dm_decide_teacher_change(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.dm_request_teacher_change(uuid,text),public.dm_decide_teacher_change(uuid,uuid,text) to service_role;