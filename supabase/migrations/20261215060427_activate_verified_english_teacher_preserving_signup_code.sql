CREATE OR REPLACE FUNCTION public.dm_teacher_signup_code(grant_id uuid, new_digest text, mail_title text, mail_html text, mail_text text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.teacher_portal_access; s public.students;
begin
 select * into r from public.teacher_portal_access where id=grant_id for update;
 if not found or r.state not in ('pending','approved') or r.branch_status<>'english' or r.branch_review_required or r.code_digest is not null then return false; end if;
 select * into s from public.students where id=r.student_id and role='student' and status='approved' and frozen_at is null for update;
 if not found or s.email is null or btrim(s.email) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then return false; end if;
 update public.teacher_portal_access set code_digest=new_digest,code_sent_at=now() where id=r.id;
 insert into public.mail_queue(student_id,to_email,kind,subject,html,text_body,priority)
 values(s.id,btrim(s.email),'ogretmen_kayit',mail_title,
 replace(mail_html,'mevcut yönetici onayı ve e-posta doğrulaması tamamlandığında kullanılabilir','e-posta doğrulamasından sonra otomatik olarak açılır'),
 replace(mail_text,'mevcut yönetici onayı ve e-posta doğrulaması tamamlandığında kullanılabilir','e-posta doğrulamasından sonra otomatik olarak açılır'),200);
 return true;
end $function$
;
create or replace function public.dm_activate_verified_teacher(p_student uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare grant_key uuid; owner_key uuid;
begin
 select a.id into grant_key from public.teacher_portal_access a
 where a.student_id=p_student and a.state='pending' and a.teacher_id is null
 and a.branch_status='english' and a.branch_declared_at is not null
 and a.branch_review_required is false and a.code_digest is not null and a.code_sent_at is not null
 for update;
 if not found then return false; end if;
 perform 1 from public.students s where s.id=p_student and s.status='approved'
 and s.role='student' and s.frozen_at is null and s.email_verified_at is not null
 and nullif(btrim(s.email),'') is not null for update;
 if not found then return false; end if;
 select id into owner_key from public.teachers where username='teacher' and active and is_admin and frozen_at is null;
 if not found then return false; end if;
 perform public.dm_teacher_portal_decide(owner_key,grant_key,'approved');
 insert into public.audit_logs(actor_role,operation,target,payload)
 values('teacher','teacherPortalAutoApproval',grant_key::text,'{"source":"verified_signup"}'::jsonb);
 return true;
end $$;
revoke all on function public.dm_activate_verified_teacher(uuid) from public,anon,authenticated,service_role;
create or replace function public.dm_verified_teacher_event() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='students' then
   perform public.dm_activate_verified_teacher(new.id);
 else
   perform public.dm_activate_verified_teacher(new.student_id);
 end if;
 return new;
exception when others then
 raise warning 'Verified teacher activation failed: %',sqlstate;
 return new;
end $$;
revoke all on function public.dm_verified_teacher_event() from public,anon,authenticated,service_role;
create trigger dm_verified_teacher_email after update of email_verified_at on public.students
for each row when (new.email_verified_at is not null and old.email_verified_at is distinct from new.email_verified_at)
execute function public.dm_verified_teacher_event();
create trigger dm_verified_teacher_code after insert or update of code_digest,code_sent_at on public.teacher_portal_access
for each row when (new.state='pending' and new.code_digest is not null and new.code_sent_at is not null)
execute function public.dm_verified_teacher_event();