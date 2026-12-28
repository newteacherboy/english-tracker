CREATE OR REPLACE FUNCTION dm_private.daily_actor(credential text)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select t.id from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where length(credential) between 16 and 512 and s.token_hash=encode(extensions.digest(credential,'sha256'),'hex')
 and s.expires_at>now() and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select from public.teacher_portal_access a
 where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'))
$function$;
create table dm_private.teacher_daily_use(
 teacher uuid references public.teachers(id) on delete cascade,
 day date, feature text, item text, primary key(teacher,day,feature,item));
create table dm_private.teacher_daily_ad(
 id uuid primary key default gen_random_uuid(),teacher uuid not null references public.teachers(id) on delete cascade,
 day date not null, feature text not null, created timestamptz default now(), tx text unique);
create index teacher_daily_ad_idx on dm_private.teacher_daily_ad(teacher,day,feature);
alter table dm_private.teacher_daily_use enable row level security;
alter table dm_private.teacher_daily_ad enable row level security;
revoke all on dm_private.teacher_daily_use,dm_private.teacher_daily_ad from public,anon,authenticated;
create function dm_private.teacher_live(t uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from public.teachers where id=t and active and frozen_at is null)
$$;
create function dm_private.daily_left(t uuid,f text) returns int language sql set search_path='' as $$
 with d as (select (now() at time zone 'Europe/Istanbul')::date as today)
 select (case f when 'certificate' then 2 else 4 end)
 + (select count(*) from dm_private.teacher_daily_ad,d where teacher=t and feature=f and day=d.today and tx is not null)
 - (select count(*) from dm_private.teacher_daily_use,d where teacher=t and feature=f and day=d.today)
$$;
create function dm_private.daily_take(t uuid,f text,items text[]) returns boolean language plpgsql set search_path='' as $$
declare d date:=(now() at time zone 'Europe/Istanbul')::date; fresh text[];
begin
 if dm_private.studio_pilot_allowed(t) then return true;end if;
 perform pg_advisory_xact_lock(hashtext('daily:'||t::text||f));
 select array_agg(distinct x) into fresh from unnest(items) x where not exists
 (select from dm_private.teacher_daily_use where teacher=t and day=d and feature=f and item=x);
 if cardinality(fresh)>dm_private.daily_left(t,f) then return false;end if;
 insert into dm_private.teacher_daily_use select t,d,f,x from unnest(fresh) x;
 return true;
end $$;
create function public.dm_teacher_daily(credential text,operation text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare t uuid:=dm_private.daily_actor(credential); d date:=(now() at time zone 'Europe/Istanbul')::date;
 f text:=payload->>'feature'; paid boolean; items text[]; ad uuid; counts jsonb; ads boolean;
begin
 if t is null then return '{"ok":false,"error":"unauthorized"}';end if;
 paid:=dm_private.studio_pilot_allowed(t);
 ads:=not exists(select from public.dm_ad_settings where key='android' and (settings->>'enabled'='false' or settings->>'rewarded'='false'));
 if operation='use' then
  if f is null or f not in ('exam','certificate') or jsonb_typeof(payload->'items') is distinct from 'array' then return '{"ok":false,"error":"invalid"}';end if;
  items:=array(select jsonb_array_elements_text(payload->'items'));
  if cardinality(items) not between 1 and (case f when 'exam' then 1 else 100 end) or exists(select from unnest(items) x where x is null or x !~ '^[a-f0-9]{64}$') then return '{"ok":false,"error":"invalid"}';end if;
  if not dm_private.daily_take(t,f,items) then return '{"ok":false,"error":"quota"}';end if;
 elsif operation='ad' then
  if paid or not ads or f is null or f not in ('exam','certificate','homework') then return '{"ok":false,"error":"invalid"}';end if;
  perform pg_advisory_xact_lock(hashtext('daily:'||t::text||f));
  if dm_private.daily_left(t,f)>0 then return '{"ok":false,"error":"available"}';end if;
  select id into ad from dm_private.teacher_daily_ad where teacher=t and day=d and feature=f and tx is null and created>now()-interval '5 minutes' order by created desc limit 1;
  if ad is null then insert into dm_private.teacher_daily_ad(teacher,day,feature) values(t,d,f) returning id into ad;end if;
 elsif operation is distinct from 'status' then return '{"ok":false,"error":"invalid"}';end if;
 select jsonb_object_agg(k,dm_private.daily_left(t,k)) into counts from unnest(array['exam','certificate','homework']) k;
 return jsonb_build_object('ok',true,'allowed',true,'paid',paid,'day',d,'left',counts,'ad',ad,'ads',ads);
end $$;
revoke all on function dm_private.daily_actor(text),dm_private.teacher_live(uuid),dm_private.daily_left(uuid,text),dm_private.daily_take(uuid,text,text[]),public.dm_teacher_daily(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.dm_teacher_daily(text,text,jsonb) to anon,authenticated,service_role;
grant select,update(tx) on dm_private.teacher_daily_ad to service_role;
CREATE OR REPLACE FUNCTION public.dm_studio_homework(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=dm_private.daily_actor(credential); p dm_private.hw_plans; d date:=(now() at time zone 'Europe/Istanbul')::date;
begin
 if actor is null then return '{"ok":false,"error":"unauthorized"}'; end if;

 if operation in ('create','edit') then
 perform pg_advisory_xact_lock(hashtext(actor::text));
 p.id:=(payload->>'id')::uuid; p.teacher_id:=actor; p.grade:=(payload->>'grade')::int; p.branch:=payload->>'branch';
 p.label:=trim(payload->>'label'); p.mode:=payload->>'mode'; p.starts:=(payload->>'start')::date;
 p.ends:=(payload->>'end')::date; p.at_time:=(payload->>'time')::time;
 p.weekdays:=array(select x::int from jsonb_array_elements_text(payload->'days') x);
 p.duration:=(payload->>'duration')::int; p.topics:=array(select x::uuid from jsonb_array_elements_text(payload->'topics') x);
 p.holidays:=array(select x::date from jsonb_array_elements_text(payload->'holidays') x);
 p.approval:=coalesce((payload->>'approval')::boolean,true); p.remind:=coalesce((payload->>'remind')::boolean,false);
 p.enabled:=true; p.created_at:=now(); p.annual_code:=payload->>'code';
 if (length(p.label) between 1 and 120 and p.mode in ('annual','weak','rotate') and p.ends between greatest(d,p.starts) and p.starts+480
 and p.duration between 1 and 30 and p.at_time<='23:55' and cardinality(p.weekdays) between 1 and 7
 and p.weekdays<@array[1,2,3,4,5,6,7] and cardinality(p.topics) between 1 and 200 and cardinality(p.holidays)<=366
 and exists(select from dm_private.hw_pupils where teacher_id=actor and class_no=p.grade and branch=p.branch)
 and exists(select from dm_private.hw_catalog where id=any(p.topics))
 and not exists(select from unnest(p.topics) x where (x is not null or p.mode<>'annual') and not exists(select from dm_private.hw_catalog where id=x))
 and (p.mode<>'annual' or exists(select from public.annual_plans where active and plan_code=p.annual_code))
 and (operation='edit' or (select count(*) from dm_private.hw_plans where teacher_id=actor and ends>=d)<30)) is not true
 then return '{"ok":false,"error":"invalid"}'; end if;
 if operation='edit' then
  update dm_private.hw_plans set grade=p.grade,branch=p.branch,label=p.label,mode=p.mode,
  starts=p.starts,ends=p.ends,weekdays=p.weekdays,at_time=p.at_time,duration=p.duration,
  topics=p.topics,holidays=p.holidays,approval=p.approval,remind=p.remind,annual_code=p.annual_code
  where id=p.id and teacher_id=actor;
  if not found then return '{"ok":false,"error":"missing"}';end if;
  delete from dm_private.hw_runs where plan=p.id and state='pending';
 else
  insert into dm_private.hw_plans select p.* on conflict do nothing;
  if found and not dm_private.daily_take(actor,'homework',array[p.id::text]) then raise exception using errcode='P4401';end if;
 end if;
 elsif operation in ('pause','resume','approve','cancel') then
 select * into p from dm_private.hw_plans where teacher_id=actor and id=(payload->>'id')::uuid for update;
 if not found then return '{"ok":false,"error":"missing"}'; end if;
 if operation='approve' then
 if not p.enabled or payload->>'day' is distinct from d::text or not exists(select from dm_private.hw_runs where plan=p.id and day=d and state='pending' and created_key::text=payload->>'key') then return '{"ok":false,"error":"expired"}';end if;
 perform dm_private.hw_send(p,d);
 elsif operation='cancel' then update dm_private.hw_runs set state='cancelled' where plan=p.id and day=d and state='pending' and created_key::text=payload->>'key';
 else update dm_private.hw_plans set enabled=operation='resume' where id=p.id; end if;
 elsif operation='list' then
 return jsonb_build_object('ok',true,'today',d,
 'classes',(select jsonb_agg(distinct jsonb_build_object('grade',class_no,'branch',branch)) from dm_private.hw_pupils where teacher_id=actor),
 'annual',(select jsonb_agg(jsonb_build_object('code',plan_code,'weeks',plan_data)) from public.annual_plans where active),
 'catalog',(select jsonb_agg(c order by level,category,topic_name) from dm_private.hw_catalog c),
 'plans',(select jsonb_agg(to_jsonb(h) order by created_at desc) from dm_private.hw_plans h where teacher_id=actor),
 'runs',(select jsonb_agg(x) from (select h.label,r.plan,r.day,r.state,r.created_key,
 (select string_agg(t->>'topic_name'||' ('||jsonb_array_length(t->'ids')||')',', ') from jsonb_array_elements(r.tasks)t) summary,
 (select count(*) from public.assignment_status where assignment_id=any(r.sent) and done_at is not null) done,
 (select sum(jsonb_array_length(payload_a.payload->'assignedStudentIds')) from public.assignments payload_a where id=any(r.sent)) total
 from dm_private.hw_runs r join dm_private.hw_plans h on h.id=r.plan where h.teacher_id=actor order by (r.state='pending') desc,r.day desc limit 100)x));
 else return '{"ok":false,"error":"invalid"}';end if;
 return '{"ok":true}';
exception when sqlstate 'P4401' then return '{"ok":false,"error":"quota"}'; when data_exception or integrity_constraint_violation then return '{"ok":false,"error":"invalid"}';
end $function$;
CREATE OR REPLACE FUNCTION dm_private.hw_tick()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare local_now timestamp:=now() at time zone 'Europe/Istanbul'; d date:=local_now::date;
 p dm_private.hw_plans; r dm_private.hw_runs; tasks_today jsonb; idx int;
begin
 update dm_private.hw_runs set state='expired' where state='pending' and day<d;
 for p in select * from dm_private.hw_plans where enabled and (starts<=d and ends>=d or remind and ends>=d-30)
 and dm_private.teacher_live(teacher_id) for update skip locked loop
 begin
 if d=any(p.holidays) then continue; end if;
 if p.remind and local_now::time>='16:00' then
 for r in update dm_private.hw_runs set reminded=true where plan=p.id and state='sent'
 and not reminded and day<d and exists(select from public.assignments a where a.id=any(sent) and a.active and a.due_date=d+1) returning * loop
 perform dm_private.enqueue_homework_push(r.sent);
 end loop;
 end if;
 if d<p.starts or d>p.ends or not (extract(isodow from d)::int=any(p.weekdays)) or local_now::time<p.at_time
 or exists(select from dm_private.hw_runs where plan=p.id and day=d) then continue; end if;
 idx:=case when p.mode='annual' then 1+(d-p.starts)/7 else
 1+(select count(*) from dm_private.hw_runs where plan=p.id and state='sent')%cardinality(p.topics) end;
 with picks as (
 select s.id,choice.topic,choice.topic_name from dm_private.hw_pupils s
 cross join lateral (
 select c.id topic,c.topic_name from dm_private.hw_catalog c
 left join lateral (select l.test_success,l.completed_at from public.lesson_progress l
 where l.student_id=s.id and l.level=c.level and l.category=c.category and l.topic_name=c.topic_name
 and l.test_success is not null and l.completed_at is not null order by l.completed_at desc nulls last,l.test_success desc limit 1) last_test on true
 where case when p.mode='weak' then c.id=any(p.topics) and last_test.test_success=false
 else c.id=p.topics[idx] end
 order by last_test.completed_at desc,c.id limit 1) choice
 where s.teacher_id=p.teacher_id and s.class_no=p.grade and s.branch=p.branch
 ), groups_today as (select topic,topic_name,jsonb_agg(id) ids from picks group by topic,topic_name)
 select coalesce(jsonb_agg(to_jsonb(g)),'[]') into tasks_today from groups_today g;
 insert into dm_private.hw_runs(plan,day,state,tasks) values(p.id,d,case when tasks_today='[]' then 'empty' else 'pending' end,tasks_today);
 if not p.approval then perform dm_private.hw_send(p,d); end if;
 exception when others then raise warning 'Homework schedule % failed: %',p.id,sqlstate;
 end;
 end loop;
end $function$;
CREATE OR REPLACE FUNCTION dm_private.hw_send(p dm_private.hw_plans, d date)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r dm_private.hw_runs; ids bigint[];
begin
 select * into r from dm_private.hw_runs where plan=p.id and day=d and state='pending' for update;
 if not found or not p.enabled or not dm_private.teacher_live(p.teacher_id)
 or d<>(now() at time zone 'Europe/Istanbul')::date then return; end if;
 with posted as (
 insert into public.assignments(teacher_id,class_no,branch,kind,title,payload,due_date,note,active)
 select p.teacher_id,p.grade,p.branch,'ders',c.topic_name,
 jsonb_build_object('konu',c.topic_name,'seviye',c.level,'kategori',c.category,
 'lessonBook',true,'assignedStudentIds',jsonb_agg(s.id),'autoPlan',p.id),d+p.duration,p.label,true
 from jsonb_array_elements(r.tasks) task join dm_private.hw_catalog c on c.id=(task->>'topic')::uuid
 join dm_private.hw_pupils s on s.teacher_id=p.teacher_id and s.class_no=p.grade and s.branch=p.branch
 and (task->'ids') ? s.id::text
 and (p.mode<>'weak' or (select l.test_success from public.lesson_progress l where l.student_id=s.id and l.level=c.level and l.category=c.category
 and l.topic_name=c.topic_name and l.test_success is not null and l.completed_at is not null order by completed_at desc,test_success desc limit 1)=false)
 group by c.id,c.topic_name,c.level,c.category returning id)
 select array_agg(id) into ids from posted;
 update dm_private.hw_runs set state=case when ids is null then 'empty' else 'sent' end,
 sent=coalesce(ids,'{}') where plan=p.id and day=d;
end $function$;
CREATE OR REPLACE FUNCTION public.dm_material_identity(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; p jsonb; logo text; school text; teacher text; group_name text;
begin
 if length(credential) between 16 and 512 then
 select t.id into actor from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;
 if operation='delete' then
  delete from dm_private.teacher_material_identity where teacher_id=actor;
  return '{"ok":true}';
 end if;

 if operation='save' then
  if jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>145000 then return '{"ok":false,"error":"invalid"}';end if;
  school=trim(coalesce(payload->>'school',''));teacher=trim(coalesce(payload->>'teacher',''));group_name=trim(coalesce(payload->>'group',''));logo=coalesce(payload->>'logo','');
  if length(school)>100 or length(teacher)>70 or length(group_name)>30 or length(logo)>135000 or
    (logo<>'' and logo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then return '{"ok":false,"error":"invalid"}';end if;
  p=jsonb_build_object('school',school,'teacher',teacher,'group',group_name,'logo',logo,
    'enabled',coalesce(payload->'enabled'='true'::jsonb,false),
    'showSchool',coalesce(payload->'showSchool'='true'::jsonb,false),
    'showTeacher',coalesce(payload->'showTeacher'='true'::jsonb,false),
    'showGroup',coalesce(payload->'showGroup'='true'::jsonb,false),
    'showLogo',coalesce(payload->'showLogo'='true'::jsonb,false),
    'mono',coalesce(payload->'mono'='true'::jsonb,false));
  insert into dm_private.teacher_material_identity(teacher_id,profile) values(actor,p)
   on conflict(teacher_id) do update set profile=excluded.profile,updated_at=now();
 elsif operation<>'get' then return '{"ok":false,"error":"invalid"}';end if;
 select profile into p from dm_private.teacher_material_identity where teacher_id=actor;
 return jsonb_build_object('ok',true,'profile',p);
end $function$;
CREATE OR REPLACE FUNCTION public.dm_ready_written_exams(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; admin boolean; docs jsonb; file_id uuid; file_kind text;
begin
 if length(credential) between 16 and 512 then
 select t.id,coalesce(t.is_admin,false) into actor,admin
 from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;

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
   if docs is not null and not dm_private.daily_take(actor,'exam',array['ready:'||file_id::text]) then return '{"ok":false,"error":"quota"}';end if;
   return coalesce(docs,'{"ok":false,"error":"missing"}'::jsonb);
 end if;
 return '{"ok":false,"error":"invalid"}';
end $function$;
CREATE OR REPLACE FUNCTION public.dm_exam_bank(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; admin boolean; items jsonb; rich_program text; rich_programs jsonb; rich_bank jsonb;
begin
 if length(credential) between 16 and 512 then
 select t.id,coalesce(t.is_admin,false) into actor,admin
 from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;

 if operation='list' then
  if jsonb_typeof(payload) is distinct from 'object' then return '{"ok":false,"error":"invalid"}';end if;
  if payload ? 'richProgram' then
   rich_program:=payload->>'richProgram';
   if jsonb_typeof(payload->'richProgram') is distinct from 'string' or rich_program not in ('standard','cyd') then return '{"ok":false,"error":"invalid"}';end if;
  end if;
  select coalesce(jsonb_agg(program order by program),'[]'::jsonb) into rich_programs from dm_private.exam_rich_practice where enabled;
  if rich_program is not null then select bank into rich_bank from dm_private.exam_rich_practice where enabled and program=rich_program;end if;
 elsif not admin or not dm_private.studio_pilot_allowed(actor) then return '{"ok":false,"error":"forbidden"}';
 elsif operation='submit' then
 if jsonb_typeof(payload->'q') is distinct from 'array' or coalesce(payload->>'level','1') not in ('0','1','2') then return '{"ok":false,"error":"invalid"}';end if;
 if jsonb_array_length(payload->'q')<>3 or not exists(select from dm_private.exam_practice e where (e.bank->(payload->>'g')) ? (payload->>'c'))
 or exists(select from jsonb_array_elements(payload->'q') x where jsonb_typeof(x)<>'string' or length(trim(x#>>'{}')) not between 1 and 900)
 or (payload->'q'->>2) !~ '^[^;]+;[^;]+$' then return '{"ok":false,"error":"invalid"}'; end if;
 insert into dm_private.teacher_exam_items(grade,code,body,author,difficulty) values((payload->>'g')::int,payload->>'c',payload->'q',actor,coalesce((payload->>'level')::int,1)) on conflict do nothing;
 if not found then return '{"ok":false,"error":"duplicate"}';end if;
 elsif operation in ('approve','retire') then
 update dm_private.teacher_exam_items set state=case when operation='approve' then 'approved' else 'retired' end,updated_at=now() where id=(payload->>'id')::uuid;
 if not found then return '{"ok":false,"error":"missing"}';end if;
 else return '{"ok":false,"error":"invalid"}';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'grade',grade,'code',code,'body',body,'level',difficulty,'state',state) order by updated_at desc),'[]') into items from dm_private.teacher_exam_items where admin or state='approved';
 return jsonb_build_object('ok',true,'admin',admin and dm_private.studio_pilot_allowed(actor),'items',items,'practice',
 case when operation='list' then (select bank from dm_private.exam_practice where id) end)
 || case when operation='list' then jsonb_build_object('richPrograms',rich_programs,'richPractice',rich_bank) else '{}'::jsonb end;
end $function$;
CREATE OR REPLACE FUNCTION public.dm_ad_claim(p_id uuid, p_transaction text, p_unit text, p_amount integer, p_event_at timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare i dm_ad_rewards.intents; st public.students; actor uuid; used integer; v jsonb; balance numeric; delta integer; expected text;
begin
 -- Called only by the service after validation of the AdMob callback.
 if exists(select from dm_private.teacher_daily_ad where id=p_id) then
  update dm_private.teacher_daily_ad set tx=p_transaction where id=p_id and tx is null
   and length(p_transaction) between 8 and 256 and p_transaction ~ '^[a-fA-F0-9]+$' and p_amount in (3,7)
   and p_unit in ('2306894202','7162953841','ca-app-pub-5025780881593375/2306894202','ca-app-pub-5025780881593375/7162953841')
   and p_event_at<=now()+interval '1 minute' and p_event_at between created-interval '30 seconds' and created+interval '15 minutes'
   and day=(now() at time zone 'Europe/Istanbul')::date and not exists(select from dm_ad_rewards.intents where transaction_id=p_transaction);
  return jsonb_build_object('credited',exists(select from dm_private.teacher_daily_ad where id=p_id and tx=p_transaction));
 end if;
 select student_id into actor from dm_ad_rewards.intents where id=p_id;
 if actor is null then return jsonb_build_object('credited',false,'reason','unknown_intent'); end if;
 -- Consistent lock order with create/status and existing wallet purchases.
 select * into st from public.students where id=actor for update;
 select * into i from dm_ad_rewards.intents where id=p_id for update;
 if i.claimed_at is not null then return jsonb_build_object('credited',true,'duplicate',true); end if;
 if st.status<>'approved' or st.role<>'student' or st.frozen_at is not null or st.username='dijimedu_demo'
 or coalesce(st.profile->>'teacher_portal_guest','false')='true' or st.username ~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$'
 then return jsonb_build_object('credited',false,'reason','inactive_student'); end if;
 expected:=case when i.kind in ('energy','shield') then '2306894202' else '7589517182' end;
 if p_transaction is null or (length(p_transaction) not between 8 and 256 or p_transaction !~ '^[a-fA-F0-9]+$') or p_event_at is null or p_unit is null or p_amount is null
 or p_unit not in (expected,'ca-app-pub-5025780881593375/'||expected,
        case when i.kind in ('energy','shield') then '7162953841' else '5948935360' end,
        'ca-app-pub-5025780881593375/'||case when i.kind in ('energy','shield') then '7162953841' else '5948935360' end)
 or p_amount<>all(case when i.kind in ('energy','shield') then array[3,7] else array[100] end)
 or p_event_at<i.created_at-interval '30 seconds' or p_event_at>i.expires_at
 or p_event_at>now()+interval '1 minute' or now()>i.expires_at+interval '24 hours'
 then return jsonb_build_object('credited',false,'reason','invalid_proof'); end if;
 if exists(select 1 from dm_ad_rewards.intents where transaction_id=p_transaction) then return jsonb_build_object('credited',false,'reason','used_transaction'); end if;
 select count(*) into used from dm_ad_rewards.intents where student_id=actor and kind=i.kind and (case when i.play_offer_id is null then play_offer_id is null else play_offer_id in (select id from dm_ad_rewards.premium_offers where game=(select game from dm_ad_rewards.premium_offers where id=i.play_offer_id)) end) and reward_day=i.reward_day and claimed_at is not null;
 if i.kind<>'shield' and used>=(case when i.kind in ('energy','shield') then 5 else 3 end) then return jsonb_build_object('credited',false,'reason','daily_limit'); end if;
 if i.play_offer_id is not null then
  if i.canceled_at is not null then return jsonb_build_object('credited',false,'reason','canceled'); end if;
  delta:=0;
 elsif i.kind='shield' then
  if i.canceled_at is not null then return jsonb_build_object('credited',false,'reason','canceled'); end if;
  if public.dm_plan(actor,'student')<>'free' then return jsonb_build_object('credited',false,'reason','ineligible_plan'); end if;
  select value into v from public.extra_data where student_id=actor and key_name='yo' for update;
  if v is null then return jsonb_build_object('credited',false,'reason','wallet_missing'); end if;
  if greatest(0,coalesce((v->>'dondurucu')::integer,0))>0 then
   return jsonb_build_object('credited',false,'reason','shield_already_owned');
  end if;
  delta:=1;
  perform dm_ad_rewards.write_shields(actor,v,delta);
 elsif i.kind='energy' then
  delta:=least(7,greatest(0,st.energy_max-st.energy));
  update public.students set energy=st.energy+delta where id=actor;
  insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,delta,st.energy+delta,'admob:'||p_transaction);
 else
  select value into v from public.extra_data where student_id=actor and key_name='yo' for update;
  if v is null then return jsonb_build_object('credited',false,'reason','wallet_missing'); end if;
  balance:=greatest(0,coalesce((v->>'altin')::numeric,0))+100; delta:=100;
  update public.extra_data set value=jsonb_set(jsonb_set(v,'{altin}',to_jsonb(balance)),'{guncelleme}',to_jsonb(floor(extract(epoch from clock_timestamp())*1000))),updated_at=now() where student_id=actor and key_name='yo';
  update public.students set gold=balance where id=actor;
 end if;
 update dm_ad_rewards.intents set claimed_at=now(),transaction_id=p_transaction,added=delta where id=p_id;
 return jsonb_build_object('credited',true,'duplicate',false,'added',delta);
end; $function$;
