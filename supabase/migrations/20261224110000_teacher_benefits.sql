-- Preserve existing free classroom limits and existing personal plan sources.
create function dm_private.studio_member(tid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.teachers t where t.id=tid and t.active and t.frozen_at is null and (
 exists(select from public.dm_entitlements e where e.account_id=t.id and e.account_role='teacher'
 and e.product_key='teacher_premium_pro' and e.state='active' and e.valid_until>now())
 or exists(select from dm_private.teacher_exam_access p where p.teacher_id=t.id and p.valid_until>now())))
$$;
create or replace function dm_private.material_entitled(actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select dm_private.studio_member(actor) or exists(select from public.teachers where id=actor and active and frozen_at is null and is_admin)
$$;
create function dm_private.personal_studio(actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.teacher_portal_access a join public.students s on a.student_id=s.id
 where s.id=actor and a.state='approved' and s.status='approved' and s.frozen_at is null and s.role='student'
 and dm_private.studio_member(a.teacher_id))
$$;
revoke all on function dm_private.personal_studio(uuid),dm_private.studio_member(uuid) from public,anon,authenticated;

-- Copy the deployed base function, keeping its named parameter references and dependencies.
do $$ declare src text; begin
 src:=pg_get_functiondef('public.dm_plan(uuid,text)'::regprocedure);
 if src not like 'CREATE OR REPLACE FUNCTION public.dm_plan(%' or to_regprocedure('dm_private.dm_plan(uuid,text)') is not null then
 raise exception 'Review base plan function before migrating';end if;
 execute replace(src,'FUNCTION public.dm_plan(','FUNCTION dm_private.dm_plan(');
end $$;
revoke all on function dm_private.dm_plan(uuid,text) from public,anon,authenticated;
create or replace function public.dm_plan(actor uuid,account_role text default 'student')
returns text language sql stable security definer set search_path='' as $$
 select case when account_role='student' and dm_private.personal_studio(actor) then 'premium_pro'
 else dm_private.dm_plan(actor,account_role) end
$$;
revoke all on function public.dm_plan(uuid,text) from public,anon,authenticated;
grant execute on function public.dm_plan(uuid,text) to service_role;
alter table dm_private.teacher_exam_items add column difficulty smallint not null default 1 check(difficulty between 0 and 2);
create unique index exam_item_unique on dm_private.teacher_exam_items(grade,code,md5(lower(trim(body->>0)))) where state<>'retired';
create or replace function public.dm_exam_bank(credential text,operation text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; admin boolean; items jsonb;
begin
 if length(credential) between 16 and 512 then
 select t.id,coalesce(t.is_admin,false) into actor,admin
 from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;
 if not admin and not dm_private.studio_member(actor) then return '{"ok":false,"error":"premium"}';end if;
 if operation='list' then null;
 elsif not admin then return '{"ok":false,"error":"forbidden"}';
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
 return jsonb_build_object('ok',true,'admin',admin,'items',items,'practice',
 case when operation='list' then (select bank from dm_private.exam_practice where id) end);
end $$;
revoke all on function public.dm_exam_bank(text,text,jsonb) from public;
grant execute on function public.dm_exam_bank(text,text,jsonb) to anon,authenticated;
