create function dm_private.sapan_award_winner()
returns trigger language plpgsql set search_path = '' as $sapan_award$
declare
  winner_id uuid;
begin
  if new.host_score = new.guest_score then
    return new;
  end if;
  winner_id := case when new.host_score > new.guest_score then new.host_id else new.guest_id end;

  insert into public.extra_data (student_id, key_name, value)
    select s.id, 'yo', jsonb_build_object('totalXp', s.xp, 'altin', s.gold)
    from public.students s where s.id = winner_id
    on conflict (student_id, key_name) do nothing;

  perform dm_private.duel_award(winner_id, new.id, 'sapan', 300, 50);
  return new;
end $sapan_award$;
revoke all on function dm_private.sapan_award_winner() from public, anon, authenticated;

create trigger sapan_award_winner
after update of state on dm_private.sapan_matches
for each row when (old.state = 'playing' and new.state = 'finished')
execute function dm_private.sapan_award_winner();

alter function public.dm_sapan_duel(text,text,uuid,jsonb) set schema dm_private;
revoke all on function dm_private.dm_sapan_duel(text,text,uuid,jsonb) from public, anon, authenticated;

create function public.dm_sapan_duel(p_token text, p_op text, p_id uuid default null, p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $sapan_rpc$
declare
  result jsonb;
  reward jsonb;
begin
  result := dm_private.dm_sapan_duel(p_token, p_op, p_id, p_data);
  if result #>> '{match,state}' = 'finished'
    and (result #>> '{match,myXP}')::integer > (result #>> '{match,theirXP}')::integer then
    select jsonb_build_object('xp', r.xp, 'gold', r.gold, 'yo', coalesce(d.value, '{}'::jsonb))
      into reward
      from dm_private.sapan_matches m
      join public.dm_game_reward_runs r
        on r.student_id = case when m.host_score > m.guest_score then m.host_id else m.guest_id end
        and r.run_id = 'duel:' || m.id || ':sapan'
      left join public.extra_data d on d.student_id = r.student_id and d.key_name = 'yo'
      where m.id = (result #>> '{match,id}')::uuid;
    if reward is not null then
      result := jsonb_set(result, '{match,reward}', reward);
    end if;
  end if;
  return result;
end $sapan_rpc$;
revoke all on function public.dm_sapan_duel(text,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.dm_sapan_duel(text,text,uuid,jsonb) to anon, authenticated;
