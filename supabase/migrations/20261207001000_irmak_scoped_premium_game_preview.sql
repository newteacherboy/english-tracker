create or replace function dm_private.game_preview_plan(actor uuid)
returns text language sql stable set search_path='' as $$
 select case when exists(select 1 from public.students s where s.id=actor
 and s.id='5c45d8e8-c8af-4c10-9edf-237d1f9df20a'::uuid and s.role='student'
 and s.status='approved' and s.frozen_at is null) then 'premium_pro'
 else public.dm_plan(actor,'student') end
$$;
revoke all on function dm_private.game_preview_plan(uuid) from public,anon,authenticated;
grant execute on function dm_private.game_preview_plan(uuid) to service_role;
do $migration$
declare item record; declaration text; updated text;
begin
 for item in select * from (values
 ('public.dm_game_access(uuid,text)','actor'),
 ('public.dm_goal3d_access(uuid)','actor'),
 ('public.dm_pwm_is_premium(uuid)','actor'),
 ('public.dm_pwm_status(uuid)','actor'),
 ('public.dm_sapan_access(uuid,uuid)','p_actor'),
 ('public.dm_surf_play(uuid,text,uuid,uuid,integer)','p_actor'),
 ('dm_private.sapan_remaining(uuid)','actor_id')
 ) v(signature,actor_arg)
 loop
  declaration:=pg_get_functiondef(item.signature::regprocedure);
  updated:=replace(declaration,format('public.dm_plan(%s,''student'')',item.actor_arg),format('dm_private.game_preview_plan(%s)',item.actor_arg));
  if updated=declaration then raise exception 'Unexpected plan check in %',item.signature; end if;
  execute updated;
 end loop;
 declaration:=pg_get_functiondef('public.dm_teacher_premium_quota(uuid,text,uuid,boolean)'::regprocedure);
 updated:=replace(declaration,'p:=public.dm_plan(p_actor,''student'');','p:=dm_private.game_preview_plan(p_actor);');
 if updated=declaration then raise exception 'Unexpected premium quota check';end if;
 execute updated;
end $migration$;