-- Development branch only. Requires teacher_exam_access entitlement migration.
create table dm_private.teacher_material_schedules(
 id uuid primary key default gen_random_uuid(),
 teacher_id uuid not null references public.teachers(id) on delete cascade,
 title text not null check(length(title) between 1 and 160),
 kind text not null check(kind in ('worksheet','lesson-book','theme-pack')),
 templates jsonb not null check(jsonb_typeof(templates)='array' and jsonb_array_length(templates) between 1 and 12 and octet_length(templates::text)<4194304),
 first_day date, annual_code text, annual_slots int[],
 weekdays int[] not null default array[1,2,3,4,5,6,7], holidays date[] not null default array[]::date[],
 use_identity boolean not null default false, notify_mail boolean not null default false, notify_push boolean not null default false,
 sequence int not null default 0,
 cadence int not null check(cadence in (1,7,14,28)),
 next_at timestamptz not null,
 paused_until timestamptz,
 enabled boolean not null default true,
 created_at timestamptz not null default now()
);
create table dm_private.teacher_material_jobs(
 id uuid primary key default gen_random_uuid(),
 schedule_id uuid not null references dm_private.teacher_material_schedules(id) on delete cascade,
 due_at timestamptz not null,
 title text not null,
 kind text not null,
 snapshot jsonb not null,
 state text not null default 'queued' check(state in ('queued','running','ready','failed','cancelled')),
 attempt int not null default 0,
 lease_until timestamptz,
 lease uuid,
 retry_at timestamptz not null default now(),
 error text,
 files jsonb,
 finished_at timestamptz,
 seen_at timestamptz,
 unique(schedule_id,due_at)
);
create index teacher_material_jobs_ready on dm_private.teacher_material_jobs(state,retry_at,lease_until);
create index teacher_material_schedules_due on dm_private.teacher_material_schedules(enabled,next_at);
alter table dm_private.teacher_material_schedules enable row level security;
alter table dm_private.teacher_material_jobs enable row level security;
revoke all on dm_private.teacher_material_schedules,dm_private.teacher_material_jobs from public,anon,authenticated;

create or replace function dm_private.material_entitled(actor uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.teachers t where t.id=actor and t.active and t.frozen_at is null
 and (coalesce(t.is_admin,false) or exists(select 1 from dm_private.teacher_exam_access a where a.teacher_id=t.id and a.valid_until>now())))
$$;
revoke all on function dm_private.material_entitled(uuid) from public,anon,authenticated;

create or replace function public.dm_material_automation(credential text, operation text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; selected uuid; new_id uuid; src record; template_list jsonb:='[]'; k text; nm text; step int; start_at timestamptz; result jsonb; template_count int; days int[]; skipped date[]; slots int[]; annual text; g int; u int;
begin
 if length(credential) between 16 and 512 then
 select t.id into actor from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;
 -- Allow teachers to retrieve already prepared files or pause schedules after Pro expiry.
 if operation in ('create','resume','retry','run') and not dm_private.material_entitled(actor) then return '{"ok":false,"error":"premium"}';end if;
 if operation='create' then
  perform pg_advisory_xact_lock(hashtext('teacher-material:'||actor::text));
  if (select count(*) from dm_private.teacher_material_schedules where teacher_id=actor)>=20 then return '{"ok":false,"error":"limit"}';end if;
  nm=trim(payload->>'title');step=(payload->>'cadence')::int;start_at=(payload->>'startAt')::timestamptz;
  if nm is null or length(nm) not between 1 and 160 or step is null or step not in (1,7,14,28) or start_at is null or start_at<now()-interval '5 minutes' or start_at>now()+interval '1 year' then return '{"ok":false,"error":"invalid"}';end if;
  days:=case when payload?'days' then array(select x::int from jsonb_array_elements_text(payload->'days') x) else array[1,2,3,4,5,6,7] end;
  skipped:=array(select x::date from jsonb_array_elements_text(payload->'holidays') x);
  if cardinality(days) not between 1 and 7 or not days<@array[1,2,3,4,5,6,7] or cardinality(skipped)>366 then return '{"ok":false,"error":"invalid"}';end if;
  if step=1 then
   while not(extract(isodow from start_at at time zone 'Europe/Istanbul')::int=any(days)) loop start_at:=start_at+interval '1 day';end loop;
  else days:=array[1,2,3,4,5,6,7];end if;
  if payload?'theme' then
   g:=(payload#>>'{theme,grade}')::int; u:=(payload#>>'{theme,unit}')::int;
   if (g between 2 and 8 and u between 1 and 12) is not true then return '{"ok":false,"error":"invalid"}';end if;
   k:='theme-pack';
   template_list:=jsonb_build_array(jsonb_build_object('title',nm,'snapshot',jsonb_build_object('grade',g,'unit',u,'selected',array['words','glossary','phrases','grammar','reading','practice','key'],'paper','color','limit',24,'questionCount',10)));
  else
  if jsonb_typeof(payload->'ids') is distinct from 'array' then return '{"ok":false,"error":"invalid"}';end if;
  template_count=jsonb_array_length(payload->'ids');
  if template_count not between 1 and 12 then return '{"ok":false,"error":"invalid"}';end if;
  for selected in select value::uuid from jsonb_array_elements_text(payload->'ids') loop
   select kind,title,snapshot into src from dm_private.teacher_generated_work where teacher_id=actor and id=selected and created_at>now()-interval '25 days';
   if not found or (k is not null and k<>src.kind) then return '{"ok":false,"error":"invalid_template"}';end if;
   k=src.kind;
   if k='worksheet' and (jsonb_typeof(src.snapshot->'questions') is distinct from 'array' or jsonb_typeof(src.snapshot->'pool') is distinct from 'array') then return '{"ok":false,"error":"invalid_template"}';end if;
   template_list=template_list||jsonb_build_array(jsonb_build_object('title',src.title,'snapshot',src.snapshot));
  end loop;
  if octet_length(template_list::text)>=4194304 or (select count(distinct value) from jsonb_array_elements_text(payload->'ids'))<>template_count then return '{"ok":false,"error":"invalid"}';end if;
  end if;
  annual:=nullif(payload->>'annual','');
  if annual is not null then
   slots:=array(select x::int from jsonb_array_elements_text(payload->'slots') x);
   if step<>7 or not exists(select from public.annual_plans a where active and plan_code=annual and jsonb_array_length(plan_data)=cardinality(slots))
    or not exists(select from unnest(slots) x where x>0)
    or exists(select from unnest(slots) x where x is null or x not between 0 and jsonb_array_length(template_list))
    then return '{"ok":false,"error":"invalid"}';end if;
  end if;
  insert into dm_private.teacher_material_schedules(teacher_id,title,kind,templates,cadence,next_at,weekdays,holidays,use_identity,notify_mail,notify_push,first_day,annual_code,annual_slots)
  values(actor,nm,k,template_list,step,start_at,days,skipped,coalesce(payload->'identity'='true'::jsonb,false),coalesce(payload->'mail'='true'::jsonb,false),coalesce(payload->'push'='true'::jsonb,false),(start_at at time zone 'Europe/Istanbul')::date,annual,slots) returning id into new_id;
 elsif operation in ('pause','resume','remove','run') then
  selected=(payload->>'id')::uuid;
  perform 1 from dm_private.teacher_material_schedules where id=selected and teacher_id=actor for update;
  if not found then return '{"ok":false,"error":"not_found"}';end if;
  if operation='pause' then
   update dm_private.teacher_material_schedules set enabled=false where id=selected;
   update dm_private.teacher_material_jobs set state='cancelled',lease=null where schedule_id=selected and state in ('running','queued');
  elsif operation='resume' then
   update dm_private.teacher_material_schedules set enabled=true,next_at=(select min(next_at+make_interval(days=>i*cadence)) from generate_series(0,3660) i
    where next_at+make_interval(days=>i*cadence)>now() and extract(isodow from (next_at+make_interval(days=>i*cadence)) at time zone 'Europe/Istanbul')::int=any(weekdays)),paused_until=null where id=selected;
  elsif operation='remove' then
   delete from dm_private.teacher_material_schedules where id=selected;
  elsif operation='run' then
   -- one outstanding request only; no ability to flood jobs
   if exists(select 1 from dm_private.teacher_material_jobs where schedule_id=selected and state in ('queued','running')) then return '{"ok":false,"error":"busy"}';end if;
   if exists(select 1 from dm_private.teacher_material_jobs where schedule_id=selected and due_at>now()-interval '15 minutes') then return '{"ok":false,"error":"cooldown"}';end if;
   insert into dm_private.teacher_material_jobs(schedule_id,due_at,title,kind,snapshot)
    select id,now(),templates->(sequence%jsonb_array_length(templates))->>'title',kind,templates->(sequence%jsonb_array_length(templates))->'snapshot' from dm_private.teacher_material_schedules where id=selected;
   update dm_private.teacher_material_schedules set sequence=sequence+1 where id=selected;
  end if;
 elsif operation in ('download','seen','retry') then
  selected=(payload->>'id')::uuid;
  select j.* into src from dm_private.teacher_material_jobs j join dm_private.teacher_material_schedules s on s.id=j.schedule_id where j.id=selected and s.teacher_id=actor;
  if not found then return '{"ok":false,"error":"not_found"}';end if;
  if operation='download' then
   if src.state<>'ready' or src.files is null then return '{"ok":false,"error":"not_ready"}';end if;
   update dm_private.teacher_material_jobs set seen_at=now() where id=selected;
   return jsonb_build_object('ok',true,'files',src.files);
  elsif operation='seen' then update dm_private.teacher_material_jobs set seen_at=now() where id=selected;
  elsif src.state='failed' and src.attempt<6 then update dm_private.teacher_material_jobs set state='queued',retry_at=now(),error=null where id=selected;
  end if;
 elsif operation is distinct from 'list' then return '{"ok":false,"error":"invalid"}';end if;
 return jsonb_build_object('ok',true,'premium',dm_private.material_entitled(actor),
  'annual',(select jsonb_agg(jsonb_build_object('code',plan_code,'weeks',plan_data) order by plan_code) from public.annual_plans where active),
  'schedules',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'kind',kind,'cadence',cadence,'annual',annual_code,'nextAt',next_at,'enabled',enabled,'count',jsonb_array_length(templates)) order by created_at desc) from dm_private.teacher_material_schedules where teacher_id=actor),'[]'),
  'jobs',coalesce((select jsonb_agg(to_jsonb(x) order by x.due_at desc) from (select j.id,j.title,j.state,j.due_at,j.error,j.seen_at,j.finished_at from dm_private.teacher_material_jobs j join dm_private.teacher_material_schedules s on s.id=j.schedule_id where teacher_id=actor order by j.due_at desc limit 50)x),'[]'));
exception when invalid_text_representation or invalid_datetime_format or numeric_value_out_of_range or check_violation then return '{"ok":false,"error":"invalid"}';
end $$;
revoke all on function public.dm_material_automation(text,text,jsonb) from public;
grant execute on function public.dm_material_automation(text,text,jsonb) to anon,authenticated;

-- Worker RPCs are service-role only. Claim atomically with active lease; finish must match lease.
create or replace function public.dm_material_claim() returns jsonb
language plpgsql security definer set search_path='' as $$
declare s dm_private.teacher_material_schedules; j dm_private.teacher_material_jobs; now_at timestamptz:=now(); nxt timestamptz; skip_day boolean; branding jsonb; slot int; week_no int;
begin
 -- Keep 25-day history, no retry storm from long suspended schedules.
 delete from dm_private.teacher_material_jobs where due_at<now_at-interval '25 days';
 update dm_private.teacher_material_jobs set state='failed',error='İşçi zaman aşımı',lease=null where state='running' and lease_until<=now_at and attempt>=3;
 for s in select * from dm_private.teacher_material_schedules where enabled and next_at<=now_at and coalesce(paused_until,'-infinity')<=now_at order by next_at limit 20 for update skip locked loop
  if dm_private.material_entitled(s.teacher_id) then
   skip_day:=(s.next_at at time zone 'Europe/Istanbul')::date=any(s.holidays) or (now_at at time zone 'Europe/Istanbul')::date=any(s.holidays) or s.next_at<now_at-interval '1 day';
   slot:=s.sequence%jsonb_array_length(s.templates);
   if s.annual_code is not null then
    week_no:=1+((s.next_at at time zone 'Europe/Istanbul')::date-s.first_day)/7;
    if week_no>cardinality(s.annual_slots) then
     update dm_private.teacher_material_schedules set enabled=false where id=s.id;continue;
    end if;
    slot:=s.annual_slots[week_no]-1;
    skip_day:=skip_day or slot<0;
   end if;
   if not skip_day then
   insert into dm_private.teacher_material_jobs(schedule_id,due_at,title,kind,snapshot) values(s.id,s.next_at,s.templates->slot->>'title',s.kind,s.templates->slot->'snapshot') on conflict do nothing;
   end if;
   nxt:=s.next_at+make_interval(days=>s.cadence*(1+floor(extract(epoch from(now_at-s.next_at))/(86400*s.cadence))::int));
   while not (extract(isodow from nxt at time zone 'Europe/Istanbul')::int=any(s.weekdays)) loop nxt:=nxt+interval '1 day';end loop;
   update dm_private.teacher_material_schedules set next_at=nxt,sequence=sequence+(not skip_day)::int where id=s.id;
  else update dm_private.teacher_material_schedules set enabled=false where id=s.id;
  end if;
 end loop;
 select a.* into j from dm_private.teacher_material_jobs a join dm_private.teacher_material_schedules b on b.id=a.schedule_id
 where ((a.state='queued' and a.retry_at<=now_at) or (a.state='running' and a.lease_until<=now_at and a.attempt<3))
 and dm_private.material_entitled(b.teacher_id) order by a.due_at limit 1 for update of a skip locked;
 if not found then return null;end if;
 update dm_private.teacher_material_jobs set state='running',attempt=attempt+1,lease=gen_random_uuid(),lease_until=now_at+interval '10 minutes' where id=j.id returning * into j;
 if to_regclass('dm_private.teacher_material_identity') is not null then
 select i.profile||'{"enabled":true}'::jsonb into branding from dm_private.teacher_material_schedules h
 join dm_private.teacher_material_identity i on h.teacher_id=i.teacher_id where h.id=j.schedule_id and h.use_identity;
 end if;
 return jsonb_build_object('identity',branding,'id',j.id,'lease',j.lease,'kind',j.kind,'snapshot',j.snapshot,'title',j.title);
end $$;
create or replace function public.dm_material_finish(job_id uuid,lease_id uuid, output jsonb default null, failure text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare j dm_private.teacher_material_jobs;
begin
 select * into j from dm_private.teacher_material_jobs where id=job_id and state='running' and lease=lease_id and lease_until>now() for update;
 if not found then return false;end if;
 if not exists(select from dm_private.teacher_material_schedules where id=j.schedule_id and dm_private.material_entitled(teacher_id)) then
  update dm_private.teacher_material_jobs set state='cancelled',lease=null where id=job_id;return false;
 end if;
 if failure is null then
  if jsonb_typeof(output) is distinct from 'array' or jsonb_array_length(output) not between 1 and 2 or octet_length(output::text)>16777216 or exists(select from jsonb_array_elements(output) x where coalesce(x->>'data','') not like 'JVBERi0%' or (x->>'name') is null or (x->>'name') !~ '^[a-zA-Z0-9_-]+[.]pdf$') then return false;end if;
  update dm_private.teacher_material_jobs set state='ready',files=output,finished_at=now(),error=null,lease=null where id=job_id;
 else
  update dm_private.teacher_material_jobs set state=case when attempt>=3 then 'failed' else 'queued' end,retry_at=now()+interval '5 minutes',error=left(failure,300),lease=null where id=job_id;
 end if;
 return true;
end $$;
revoke all on function public.dm_material_claim(),public.dm_material_finish(uuid,uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.dm_material_claim(),public.dm_material_finish(uuid,uuid,jsonb,text) to service_role;
