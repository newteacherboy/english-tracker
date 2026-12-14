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
 values(s.id,btrim(s.email),'ogretmen_kayit',mail_title,mail_html,mail_text,200);
 return true;
end $function$
;
revoke all on function public.dm_teacher_signup_code(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.dm_teacher_signup_code(uuid,text,text,text,text) to service_role;
