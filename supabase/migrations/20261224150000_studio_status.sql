-- Called by billing with a portal token. Never infer a purchase from classroom limits.
create function public.dm_studio_status(credential text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('teacher',t,'active',dm_private.studio_member(t))
 from (select dm_private.studio_actor(credential) as t) valid where t is not null
$$;
revoke all on function public.dm_studio_status(text) from public,anon,authenticated;
grant execute on function public.dm_studio_status(text) to service_role;
