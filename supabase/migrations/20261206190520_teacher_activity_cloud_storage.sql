create table public.dm_teacher_activity_sets (
 teacher_id uuid not null references public.teachers(id) on delete cascade,
 id uuid not null,
 kind text not null,
 signature text not null,
 snapshot jsonb not null,
 created_at timestamptz not null default now(),
 primary key (teacher_id,id)
);
create unique index dm_teacher_activity_sets_signature on public.dm_teacher_activity_sets
 (teacher_id,kind,(extensions.digest(signature,'sha256')));
alter table public.dm_teacher_activity_sets enable row level security;
revoke all on public.dm_teacher_activity_sets from public, anon, authenticated;

create function public.dm_teacher_activity_store(
 credential text, operation text, activity jsonb default null
) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 owner_id uuid;
 activity_id uuid;
 kind_value text;
 signature_value text;
 snapshot_value jsonb;
begin
 if credential is null or length(credential) not between 16 and 512 then
  return '{"ok":false,"error":"unauthorized"}';
 end if;
 select t.id into owner_id
 from public.portal_sessions s
 join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex')
  and s.expires_at>now() and s.role='teacher' and s.session_scope='standard'
  and t.username='teacher' and t.is_admin and t.active and t.frozen_at is null
  and (s.teacher_portal_access_id is null or exists(
   select from public.teacher_portal_access a
    where a.id=s.teacher_portal_access_id and a.teacher_id=t.id
      and a.version=s.teacher_portal_version and a.state='approved'
  ));
 if owner_id is null then return '{"ok":false,"error":"unauthorized"}'; end if;

 if operation='list' then
  return jsonb_build_object('ok',true,'items',coalesce((
   select jsonb_agg(a.snapshot order by a.created_at desc,a.id)
   from public.dm_teacher_activity_sets a where a.teacher_id=owner_id
  ),'[]'::jsonb));
 end if;
 if operation not in ('save','import') or operation is null then
  return '{"ok":false,"error":"invalid"}';
 end if;
 if activity is null or jsonb_typeof(activity)<>'object' or octet_length(activity::text)>524288
  or coalesce(activity->>'id','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  or coalesce(jsonb_typeof(activity->'questions'),'')<>'array' then
  return '{"ok":false,"error":"invalid"}';
 end if;
 kind_value:=activity->>'type';
 signature_value:=activity->>'signature';
 if coalesce(kind_value,'') not in ('picture','pairs','listen','letters','groups','sentence','blank','quiz','odd','scene','bingo')
  or coalesce(length(signature_value),0) not between 1 and 51200
  or coalesce(length(activity->>'title'),0) not between 1 and 120
  or jsonb_array_length(activity->'questions') not between 1 and 50 then
  return '{"ok":false,"error":"invalid"}';
 end if;
 activity_id:=(activity->>'id')::uuid;
 snapshot_value:=activity-'unsaved';
 insert into public.dm_teacher_activity_sets(teacher_id,id,kind,signature,snapshot)
 values(owner_id,activity_id,kind_value,signature_value,snapshot_value)
 on conflict do nothing;
 if found then return jsonb_build_object('ok',true,'item',snapshot_value); end if;
 select a.snapshot into snapshot_value from public.dm_teacher_activity_sets a
 where a.teacher_id=owner_id and a.kind=kind_value and a.signature=signature_value
   and (operation='import' or a.id=activity_id)
 limit 1;
 if found then return jsonb_build_object('ok',true,'item',snapshot_value); end if;
 return '{"ok":false,"error":"duplicate"}';
end;
$$;
revoke all on function public.dm_teacher_activity_store(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.dm_teacher_activity_store(text,text,jsonb) to anon, authenticated;
