create or replace function public.dm_team_premium_bind(actor uuid,ticket uuid,game_key text,run_key uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare active_since timestamptz; issued timestamptz;
begin
 select t.issued_at into issued from dm_private.team_tickets t where t.id=ticket and t.student_id=actor;
 if issued is null then return false;end if;
 case game_key
  when 'dortnala' then select started_at into active_since from public.dm_dortnala_runs where student_id=actor and run_id=run_key and result is null;
  when 'tower' then select started_at into active_since from public.dm_tower_runs where student_id=actor and run_id=run_key and result is null;
  when 'word-goal' then select started_at into active_since from public.dm_goal_runs where student_id=actor and run_id=run_key and result is null;
  when 'papizzle' then select started_at into active_since from public.dm_papizzle_runs where student_id=actor and run_id=run_key and result is null;
  when 'cloud-flight' then select started_at into active_since from public.dm_cloud_runs where student_id=actor and run_id=run_key and result is null;
  when 'word-blocks' then select started_at into active_since from public.dm_blocks_runs where student_id=actor and run_id=run_key and result is null;
  when 'rally' then select created_at into active_since from public.dm_rally_runs where student_id=actor and id=run_key and status='playing';
  else return false;
 end case;
 if active_since is null or active_since<issued then return false;end if;
 return dm_private.team_bind(actor,ticket,'premium',game_key,run_key);
end $$;
create function dm_private.team_dortnala_finished() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.result is null and new.result='win' then
    perform dm_private.team_score(new.student_id,'premium','dortnala',new.run_id);
  end if;
  return new;
end $$;
revoke all on function dm_private.team_dortnala_finished() from public,anon,authenticated;

create trigger dm_team_dortnala_finished after update of result on public.dm_dortnala_runs
for each row execute function dm_private.team_dortnala_finished();

-- Reconcile only wins verified by the race service with no existing reward receipt.
do $$
declare repair record;
begin
  for repair in
    select r.student_id, jsonb_agg(jsonb_build_object(
      'key','arcade:dortnala:'||r.run_id::text,'game','dortnala','xp',300
    )) as receipts
    from public.dm_dortnala_runs r
    join public.students s on s.id=r.student_id
    where r.result='win' and r.correct_count=12 and s.role='student'
      and s.status='approved' and s.frozen_at is null and s.username<>'dijimedu_demo'
      and not exists (select 1 from public.dm_game_reward_runs l
        where l.student_id=r.student_id and l.run_id='arcade:dortnala:'||r.run_id::text)
    group by r.student_id
  loop
    insert into public.extra_data(student_id,key_name,value)
      select id,'yo',jsonb_build_object('totalXp',coalesce(xp,0),'altin',coalesce(gold,0))
      from public.students where id=repair.student_id on conflict (student_id,key_name) do nothing;
    perform public.dm_arcade_xp_claim(repair.student_id,repair.receipts);
  end loop;
end $$;
