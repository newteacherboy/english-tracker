-- Bind the verified Word Goal run before returning it to the Team player.
-- If the binding fails, the run and its energy charge roll back together.
create or replace function public.dm_team_word_goal_start(actor uuid, ticket uuid, run_key uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 game_result jsonb;
 started public.dm_goal_runs;
 issued timestamptz;
begin
 perform 1 from public.students where id=actor for update;
 game_result:=public.dm_goal_start(actor,run_key);
 select * into started from public.dm_goal_runs
 where student_id=actor and run_id=(game_result->>'runId')::uuid;

 if exists (
  select 1 from dm_private.team_runs
  where student_id=actor and kind='premium' and game='word-goal' and run_id=started.run_id
 ) then
  return game_result||jsonb_build_object('teamPoints', public.dm_team_premium_points(actor,'word-goal',started.run_id));
 end if;

 select t.issued_at into issued from dm_private.team_tickets t
 where t.id=ticket and t.student_id=actor and t.kind='premium';
 if started.run_id is not null and started.started_at<issued then
  -- A pre-existing personal run can finish before a new Team run starts.
  return game_result||jsonb_build_object('teamEnrolled',false);
 end if;
 if started.result is not null or issued is null
  or not dm_private.team_bind(actor,ticket,'premium','word-goal',started.run_id) then
  raise exception 'Takım oyunu doğrulanamadı. Takımım ekranından yeniden başlat.';
 end if;
 return game_result;
end
$$;

revoke all on function public.dm_team_word_goal_start(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.dm_team_word_goal_start(uuid,uuid,uuid) to service_role;
