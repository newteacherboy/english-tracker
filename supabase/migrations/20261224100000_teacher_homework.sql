-- Development only. The scheduler uses Istanbul civil dates, never the browser clock.
create table dm_private.hw_plans(
 id uuid primary key, teacher_id uuid not null references public.teachers on delete cascade,
 grade int not null, branch text not null, label text not null, mode text not null,
 starts date not null, ends date not null, weekdays int[] not null, at_time time not null,
 duration int not null, topics uuid[] not null, holidays date[] not null,
 approval boolean not null, remind boolean not null, enabled boolean default true not null,
 annual_code text, created_at timestamptz default now()
);
create table dm_private.hw_runs(
 created_key uuid default gen_random_uuid(), plan uuid references dm_private.hw_plans on delete cascade, day date, state text not null,
 tasks jsonb not null default '[]', sent bigint[] not null default '{}', reminded boolean default false,
 primary key(plan,day)
);
create index hw_owner on dm_private.hw_plans(teacher_id);
alter table dm_private.hw_plans enable row level security;
alter table dm_private.hw_runs enable row level security;
revoke all on dm_private.hw_plans,dm_private.hw_runs from public,anon,authenticated;

create function dm_private.studio_actor(credential text) returns uuid language sql stable security definer set search_path='' as $$
 select t.id from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where length(credential) between 16 and 512 and s.token_hash=encode(extensions.digest(credential,'sha256'),'hex')
 and s.expires_at>now() and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select from public.teacher_portal_access a
 where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'))
$$;
create view dm_private.hw_catalog as
select id,level,category,topic_name from public.lesson_topics
where active and level in ('A1','A2','B1','B2') and category in ('grammar','comm','pron','vocab')
and length(topic_name) between 1 and 160
and case when jsonb_typeof(coalesce(content->'testJSON',content->'test'))='array'
 then jsonb_array_length(coalesce(content->'testJSON',content->'test')) between 2 and 40 else false end;
create view dm_private.hw_pupils as
 select id,teacher_id,class_no,coalesce(branch,'') branch,username from public.students s
 where status='approved' and role='student' and frozen_at is null and teacher_id is not null
 and username<>'dijimedu_demo' and coalesce(profile->>'teacher_portal_guest','')<>'true'
 and not exists(select from public.teacher_portal_guests g where g.student_id=s.id);
revoke all on dm_private.hw_catalog,dm_private.hw_pupils from public,anon,authenticated;

create function dm_private.hw_send(p dm_private.hw_plans,d date) returns void
language plpgsql set search_path='' as $$
declare r dm_private.hw_runs; ids bigint[];
begin
 select * into r from dm_private.hw_runs where plan=p.id and day=d and state='pending' for update;
 if not found or not p.enabled or not dm_private.material_entitled(p.teacher_id)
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
end $$;

create function dm_private.hw_tick() returns void language plpgsql security definer set search_path='' as $$
declare local_now timestamp:=now() at time zone 'Europe/Istanbul'; d date:=local_now::date;
 p dm_private.hw_plans; r dm_private.hw_runs; tasks_today jsonb; idx int;
begin
 update dm_private.hw_runs set state='expired' where state='pending' and day<d;
 for p in select * from dm_private.hw_plans where enabled and (starts<=d and ends>=d or remind and ends>=d-30)
 and dm_private.material_entitled(teacher_id) for update skip locked loop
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
end $$;
revoke all on function dm_private.hw_tick(),dm_private.hw_send(dm_private.hw_plans,date),dm_private.studio_actor(text) from public,anon,authenticated;
-- Install only when the feature migration is deliberately applied.
do $$ begin if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('dm-studio-homework','*/5 * * * *','select dm_private.hw_tick()');
end if; end $$;

create function public.dm_studio_homework(credential text,operation text,payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=dm_private.studio_actor(credential); p dm_private.hw_plans; d date:=(now() at time zone 'Europe/Istanbul')::date;
begin
 if actor is null then return '{"ok":false,"error":"unauthorized"}'; end if;
 if operation not in ('pause','cancel') and not dm_private.material_entitled(actor) then return '{"ok":false,"error":"premium"}'; end if;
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
 else insert into dm_private.hw_plans select p.* on conflict do nothing;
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
exception when data_exception or integrity_constraint_violation then return '{"ok":false,"error":"invalid"}';
end $$;
revoke all on function public.dm_studio_homework(text,text,jsonb) from public;
grant execute on function public.dm_studio_homework(text,text,jsonb) to anon,authenticated;
