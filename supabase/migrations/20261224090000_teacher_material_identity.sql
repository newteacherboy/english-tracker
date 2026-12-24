-- Teacher-owned printing identity; no student roster stored here.
create table dm_private.teacher_material_identity (
 teacher_id uuid primary key references public.teachers(id) on delete cascade,
 profile jsonb not null check (jsonb_typeof(profile)='object'),
 updated_at timestamptz not null default now()
);
alter table dm_private.teacher_material_identity enable row level security;
revoke all on dm_private.teacher_material_identity from public,anon,authenticated;

create or replace function public.dm_material_identity(credential text,operation text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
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
 if not dm_private.material_entitled(actor) then return '{"ok":false,"error":"premium"}';end if;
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
end $$;
revoke all on function public.dm_material_identity(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.dm_material_identity(text,text,jsonb) to anon,authenticated;
