-- Widen only the storage ceiling; old reward functions keep their legacy amounts.
alter table public.dm_virtual_duel_runs add constraint dm_virtual_duel_runs_xp_v2_check check (xp between 0 and 200);
alter table public.dm_virtual_duel_runs drop constraint dm_virtual_duel_runs_xp_check;
-- Service-only wallet status for authenticated application handlers.
create or replace function public.dm_energy_v2_status(p_actor uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('energyMode',dm_private.energy_v2_enabled(s.id),'regularEnergy',s.energy,'paidEnergy',coalesce(w.balance,0),'energyMax',s.energy_max,'unlimited',public.dm_plan(s.id,'student')='premium_pro') from public.students s left join public.dm_paid_energy_wallets w on w.student_id=s.id where s.id=p_actor and s.role='student' and s.status='approved' and s.frozen_at is null
$$;
revoke all on function public.dm_energy_v2_status(uuid) from public,anon,authenticated;
grant execute on function public.dm_energy_v2_status(uuid) to service_role;