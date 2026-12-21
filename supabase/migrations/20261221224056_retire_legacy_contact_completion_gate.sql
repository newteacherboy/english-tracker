CREATE OR REPLACE FUNCTION dm_private.rpc_ogrenci(p_t text, p_ogrenci text)
 RETURNS students
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ses public.portal_sessions; s public.students;
begin
 if p_t is null or length(p_t) not between 20 and 200 then return null; end if;
 select * into ses from public.portal_sessions where token_hash=encode(sha256(convert_to(p_t,'UTF8')),'hex');
 if not found or ses.expires_at<=now() or ses.role<>'student' or ses.student_id is null or ses.teacher_portal_access_id is not null then return null; end if;
 select * into s from public.students where id=ses.student_id;
 if not found or s.frozen_at is not null or s.status<>'approved' or s.role<>'student'
  or coalesce(s.profile->>'teacher_portal_guest','')='true'
  or s.username ~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$' then return null; end if;
 if coalesce(p_ogrenci,'')<>'' and p_ogrenci<>s.id::text and dm_private.tr_ad(p_ogrenci)<>dm_private.tr_ad(s.username) then return null; end if;

 -- Son görülme en fazla 5 dakikada bir; aynı anda gelen okumalar birbirini beklemesin (kilitliyse atla, diğeri yazıyor)
 if ses.last_seen_at is null or ses.last_seen_at < now()-interval '5 minutes' then
  update public.portal_sessions set last_seen_at=now()
  where id in (select p.id from public.portal_sessions p where p.id=ses.id and (p.last_seen_at is null or p.last_seen_at < now()-interval '5 minutes') for update skip locked);
 end if;
 return s;
end $function$
;
CREATE OR REPLACE FUNCTION public.student_contact_state(p_student uuid, p_claim boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if not exists(select 1 from public.students where id=p_student and role='student') then
   raise exception 'Student not found' using errcode='P0002';
 end if;
 -- Legacy contact completion gate retired. Email verification status is reported independently.
 return jsonb_build_object('eksik',false,'donuk',false,'uyari',false);
end $function$
;
