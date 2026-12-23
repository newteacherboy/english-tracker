begin;
create table dm_private.teacher_push_devices(
 token text primary key,platform text not null check(platform in ('ios','android')),
 session_id uuid not null references public.portal_sessions(id) on delete cascade,
 updated_at timestamptz not null default now());
create index teacher_push_session_idx on dm_private.teacher_push_devices(session_id);
create table dm_private.teacher_push_runs(
 day_tr date,slot text, title text,body text,sent int,failed int,created_at timestamptz default now(),primary key(day_tr,slot));
revoke all on dm_private.teacher_push_devices,dm_private.teacher_push_runs from public,anon,authenticated;
create view dm_private.teacher_push_sessions as
 select p.id from public.portal_sessions p join public.teachers t on t.id=p.teacher_id
 left join public.teacher_portal_access a on a.id=p.teacher_portal_access_id
 where p.role='teacher' and p.session_scope='standard' and p.smartboard_pairing_id is null
 and p.expires_at>now() and t.active and t.frozen_at is null
 and (p.teacher_portal_access_id is null or (a.teacher_id=t.id and a.state='approved' and a.version=p.teacher_portal_version));
revoke all on dm_private.teacher_push_sessions from public,anon,authenticated;
create function dm_private.forget_teacher_device() returns trigger language plpgsql security definer set search_path='' as $$
begin delete from dm_private.teacher_push_devices where token=new.token;return new;end $$;
revoke all on function dm_private.forget_teacher_device() from public,anon,authenticated;
create trigger student_push_device_owner after insert or update on public.dm_push_tokens for each row execute function dm_private.forget_teacher_device();
create function public.dm_teacher_push_service(op text,arg jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare sid uuid; d date:=(now() at time zone 'Europe/Istanbul')::date; period text:=arg->>'slot'; result jsonb;
begin
 if op in ('register','unregister') then
  sid:=(arg->>'session')::uuid;
  if not exists(select 1 from dm_private.teacher_push_sessions where id=sid) then return 'false'::jsonb; end if;
  if op='unregister' then delete from dm_private.teacher_push_devices where session_id=sid and token=arg->>'token';return 'true'::jsonb;end if;
  delete from public.dm_push_tokens where token=arg->>'token';
  insert into dm_private.teacher_push_devices(token,platform,session_id) values(arg->>'token',arg->>'platform',sid)
  on conflict(token) do update set session_id=excluded.session_id,platform=excluded.platform,updated_at=now();
  return 'true'::jsonb;
 elsif op='claim' then
  if period is null or period not in ('09:30','13:00','21:00') or to_char(now() at time zone 'Europe/Istanbul','HH24:MI')<>period then return null;end if;
  insert into dm_private.teacher_push_runs(day_tr,slot,title,body) values(d,period,arg->>'title',arg->>'body') on conflict do nothing;
  if not found then return null;end if;
  select coalesce(jsonb_agg(jsonb_build_object('token',v.token,'platform',v.platform)),'[]'::jsonb) into result
  from dm_private.teacher_push_devices v join dm_private.teacher_push_sessions s on s.id=v.session_id
  where not exists(select 1 from public.dm_push_tokens u where u.token=v.token);
  return result;
 elsif op='finish' then
  update dm_private.teacher_push_runs set sent=(arg->>'sent')::int,failed=(arg->>'failed')::int where day_tr=d and slot=period;
 elsif op='remove' then delete from dm_private.teacher_push_devices where token in(select jsonb_array_elements_text(arg->'dead'));
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function public.dm_teacher_push_service(text,jsonb) from public,anon,authenticated;
grant execute on function public.dm_teacher_push_service(text,jsonb) to service_role;
commit;