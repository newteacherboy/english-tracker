-- service_role için dm_private.team_champion_cycles okuma izni ve security definer koruması.
grant select on dm_private.team_champion_cycles to service_role;
grant select on dm_private.champion_reward_receipts to service_role;

create or replace function dm_private.team_champion_access(p_student uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from dm_private.team_champion_cycles c
    where c.team_id is not null
      and now() >= c.cycle_end
      and now() < c.reward_ends_at
      and p_student = any(c.member_ids)
  );
$$;

revoke all on function dm_private.team_champion_access(uuid) from public, anon, authenticated;
grant execute on function dm_private.team_champion_access(uuid) to service_role;
