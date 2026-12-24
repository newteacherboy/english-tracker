-- Pilot. Only an active teacher Pro entitlement or an administrator may access the shared pool.
create table dm_private.teacher_exam_access(
 teacher_id uuid primary key references public.teachers(id) on delete cascade,
 valid_until timestamptz not null
);
create table dm_private.teacher_exam_items(
 id uuid primary key default gen_random_uuid(),
 grade integer not null check(grade between 5 and 12),
 code text not null check(code ~ '^E(NG[.])?[0-9]{1,2}[.][0-9]+[.][RWVG][0-9]+$'),
 body jsonb not null check(jsonb_typeof(body)='array' and jsonb_array_length(body)=3 and octet_length(body::text)<12000),
 state text not null default 'pending' check(state in ('pending','approved','retired')),
 author uuid references public.teachers(id) on delete set null,
 updated_at timestamptz not null default now()
);
alter table dm_private.teacher_exam_access enable row level security;
alter table dm_private.teacher_exam_items enable row level security;
revoke all on dm_private.teacher_exam_access,dm_private.teacher_exam_items from public, anon, authenticated;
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
 if not admin and not exists(select from dm_private.teacher_exam_access where teacher_id=actor and valid_until>now()) then return '{"ok":false,"error":"premium"}';end if;
 if operation='list' then null;
 elsif not admin then return '{"ok":false,"error":"forbidden"}';
 elsif operation='submit' then
 if jsonb_typeof(payload->'q') is distinct from 'array' then return '{"ok":false,"error":"invalid"}';end if;
 if exists(select from jsonb_array_elements(payload->'q') x where jsonb_typeof(x)<>'string' or length(trim(x#>>'{}')) not between 1 and 900)
 or (payload->'q'->>2) !~ '^[^;]+;[^;]+$' then return '{"ok":false,"error":"invalid"}'; end if;
 insert into dm_private.teacher_exam_items(grade,code,body,author) values((payload->>'g')::int,payload->>'c',payload->'q',actor);
 elsif operation in ('approve','retire') then
 update dm_private.teacher_exam_items set state=case when operation='approve' then 'approved' else 'retired' end,updated_at=now() where id=(payload->>'id')::uuid;
 if not found then return '{"ok":false,"error":"missing"}';end if;
 else return '{"ok":false,"error":"invalid"}';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'grade',grade,'code',code,'body',body,'state',state) order by updated_at desc),'[]') into items from dm_private.teacher_exam_items where admin or state='approved';
 return jsonb_build_object('ok',true,'admin',admin,'items',items);
end $$;
revoke all on function public.dm_exam_bank(text,text,jsonb) from public;
grant execute on function public.dm_exam_bank(text,text,jsonb) to anon,authenticated;
