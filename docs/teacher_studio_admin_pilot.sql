-- The pilot is restricted by server-verified session, not a UI flag.
create function dm_private.studio_pilot_allowed(actor uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.teachers t where t.id=actor and t.username='teacher' and t.is_admin and t.active and t.frozen_at is null)
$$;
revoke all on function dm_private.studio_pilot_allowed(uuid) from public,anon,authenticated;
create or replace function dm_private.studio_member(tid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select dm_private.studio_pilot_allowed(tid)
$$;
create or replace function dm_private.material_entitled(actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select dm_private.studio_pilot_allowed(actor)
$$;
create or replace function dm_private.studio_actor(credential text) returns uuid language sql stable security definer set search_path='' as $$
 select t.id from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where length(credential) between 16 and 512 and s.token_hash=encode(extensions.digest(credential,'sha256'),'hex')
 and s.expires_at>now() and s.role='teacher' and s.session_scope='standard' and dm_private.studio_pilot_allowed(t.id)
 and (s.teacher_portal_access_id is null or exists(select from public.teacher_portal_access a
 where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'))
$$;
do $$ declare fn regprocedure; src text; begin
 foreach fn in array array['public.dm_exam_bank(text,text,jsonb)'::regprocedure,'public.dm_material_identity(text,text,jsonb)'::regprocedure,'public.dm_material_automation(text,text,jsonb)'::regprocedure] loop
 src:=pg_get_functiondef(fn);
 if position('if actor is null then' in src)=0 then raise exception 'Pilot authorization marker missing: %',fn; end if;
 execute replace(src,'if actor is null then','if actor is null or not dm_private.studio_pilot_allowed(actor) then');
 end loop;
end $$;
create function public.dm_studio_preview(credential text,operation text,payload jsonb default '{}') returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('ok',true,'allowed',dm_private.studio_actor(credential) is not null)
$$;
revoke all on function public.dm_studio_preview(text,text,jsonb) from public;
grant execute on function public.dm_studio_preview(text,text,jsonb) to anon,authenticated;
-- Material worker and delivery remain paused until production worker setup.
do $$ begin
 if to_regclass('cron.job') is not null then
  if exists(select from cron.job where jobname='dm-material-ready') then perform cron.unschedule('dm-material-ready'); end if;
 end if;
end $$;
