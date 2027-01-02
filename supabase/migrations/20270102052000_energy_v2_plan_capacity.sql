alter table public.students add constraint dm_energy_capacity_plan_v2 check (energy_max in (25,40,50,60,75,100) and energy>=0) not valid;
alter table public.students validate constraint dm_energy_capacity_plan_v2;
alter table public.students drop constraint dm_energy_capacity_plan;
-- Provisional plan capacities agreed range 50–100; preserve Premium Pro unlimited.
create or replace function dm_private.energy_v2_capacity(p_plan text) returns integer language sql immutable set search_path='' as $$
 select case p_plan when 'premium_pro' then 100 when 'pro' then 75 else 50 end
$$;
revoke all on function dm_private.energy_v2_capacity(text) from public,anon,authenticated;
grant execute on function dm_private.energy_v2_capacity(text) to service_role;
CREATE OR REPLACE FUNCTION public.dm_energy_fixed_capacity()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare lim jsonb:=public.dm_plan_limits(public.dm_plan(new.id,'student')); cap int:=(lim->>'energyMax')::int; ceiling int:=cap;
begin
 if dm_private.energy_v2_enabled(new.id) then
   cap:=dm_private.energy_v2_capacity(public.dm_plan(new.id,'student'));ceiling:=cap;
 end if;
 new.energy_max:=cap;
 if (lim->>'unlimitedEnergy')::boolean then new.energy:=cap;return new;end if;
 if tg_op='UPDATE' then
  if old.energy_max=cap then ceiling:=greatest(cap,coalesce(old.energy,0));
  else ceiling:=cap+greatest(0,coalesce(old.energy,0)-coalesce(old.energy_max,cap));end if;
 end if;
 if current_setting('dm.daily_energy_credit',true)=new.id::text and tg_op='UPDATE' then
  ceiling:=greatest(ceiling,coalesce(old.energy,0),cap)+30;
 end if;
 new.energy:=greatest(0,least(ceiling,coalesce(new.energy,cap)));
 return new;
end $function$;
create or replace function dm_private.energy_v2_sync_capacity() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then update public.students set energy_max=energy_max where id=old.actor;return old;
 else update public.students set energy_max=energy_max where id=new.actor;return new;end if;
end;$$;
revoke all on function dm_private.energy_v2_sync_capacity() from public,anon,authenticated;
drop trigger if exists dm_energy_v2_sync_capacity on dm_private.energy_v2_rollout;
create trigger dm_energy_v2_sync_capacity after insert or delete on dm_private.energy_v2_rollout for each row execute function dm_private.energy_v2_sync_capacity();
-- This reports the plan limits for an authenticated server-selected student.
create or replace function public.dm_energy_v2_plan_limits(p_actor uuid) returns jsonb language sql stable set search_path='' as $$
 select public.dm_plan_limits(public.dm_plan(p_actor,'student')) ||
 case when dm_private.energy_v2_enabled(p_actor) then jsonb_build_object('energyMax',dm_private.energy_v2_capacity(public.dm_plan(p_actor,'student')),'energyMode',true) else '{}'::jsonb end
$$;
revoke all on function public.dm_energy_v2_plan_limits(uuid) from public,anon,authenticated;
grant execute on function public.dm_energy_v2_plan_limits(uuid) to service_role;