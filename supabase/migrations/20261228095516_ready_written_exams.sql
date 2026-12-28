-- Ready written exams: private, published files only; same teacher entitlement as dm_exam_bank.
create table dm_private.ready_written_exams (
 id uuid primary key default gen_random_uuid(),
 grade smallint not null check (grade between 2 and 12),
 term smallint not null check (term in (1,2)),
 exam_no smallint not null check (exam_no in (1,2)),
 title text not null check (char_length(title) between 1 and 180),
 school_year text not null default '2026–2027' check (char_length(school_year) between 1 and 32),
 scenario text not null default '' check (char_length(scenario)<=100),
 description text not null default '' check (char_length(description)<=500),
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table dm_private.ready_written_exam_files (
 exam_id uuid not null references dm_private.ready_written_exams(id) on delete cascade,
 kind text not null check (kind in ('student_pdf','student_docx','key_pdf','key_docx')),
 filename text not null check (char_length(filename) between 1 and 180 and position('/' in filename)=0 and position(chr(92) in filename)=0),
 content bytea not null check (octet_length(content) between 1 and 8388608),
 primary key (exam_id,kind),
 check ((kind like '%_pdf' and lower(filename) like '%.pdf' and substring(content from 1 for 5)=decode('255044462d','hex')) or
 (kind like '%_docx' and lower(filename) like '%.docx' and substring(content from 1 for 4)=decode('504b0304','hex')))
);
alter table dm_private.ready_written_exams enable row level security;
alter table dm_private.ready_written_exam_files enable row level security;
revoke all on dm_private.ready_written_exams, dm_private.ready_written_exam_files from public,anon,authenticated,service_role;
create function public.dm_ready_written_exams(credential text,operation text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid; admin boolean; docs jsonb; file_id uuid; file_kind text;
begin
 if length(credential) between 16 and 512 then
 select t.id,coalesce(t.is_admin,false) into actor,admin
 from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null or not dm_private.studio_pilot_allowed(actor) then return '{"ok":false,"error":"unauthorized"}';end if;
 if not admin and not dm_private.studio_member(actor) then return '{"ok":false,"error":"premium"}';end if;
 if operation='list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'grade',e.grade,'term',e.term,'exam',e.exam_no,'title',e.title,'year',e.school_year,'scenario',e.scenario,'description',e.description,'files',(select jsonb_agg(f.kind order by f.kind) from dm_private.ready_written_exam_files f where f.exam_id=e.id)) order by e.grade,e.term,e.exam_no,e.created_at desc),'[]'::jsonb)
   into docs from dm_private.ready_written_exams e where e.published and exists(select 1 from dm_private.ready_written_exam_files f where f.exam_id=e.id and f.kind='student_pdf');
   return jsonb_build_object('ok',true,'items',docs);
 elsif operation='file' then
   if coalesce(payload->>'id','') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return '{"ok":false,"error":"invalid"}'; end if;
   file_id:=(payload->>'id')::uuid; file_kind:=payload->>'kind';
   select jsonb_build_object('ok',true,'filename',f.filename,'content',encode(f.content,'base64')) into docs
   from dm_private.ready_written_exam_files f join dm_private.ready_written_exams e on e.id=f.exam_id
   where f.exam_id=file_id and f.kind=file_kind and e.published and exists(select 1 from dm_private.ready_written_exam_files sf where sf.exam_id=e.id and sf.kind='student_pdf');
   return coalesce(docs,'{"ok":false,"error":"missing"}'::jsonb);
 end if;
 return '{"ok":false,"error":"invalid"}';
end $$;
revoke all on function public.dm_ready_written_exams(text,text,jsonb) from public;
grant execute on function public.dm_ready_written_exams(text,text,jsonb) to anon,authenticated;
