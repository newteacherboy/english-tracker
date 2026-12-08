-- Sentence races award the team bonus to the winner who reached the finish.
-- Classic duels keep their six-correct-answer requirement.
create or replace function dm_private.team_duel_finished()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status <> 'finished' or old.status is not distinct from 'finished' then
  return new;
 end if;

 if new.mode = 'race' then
  if new.outcome = 'host' and (new.host_reward->>'finished')::boolean is true then
   perform dm_private.team_score(new.host_id,'duel','duel',new.id);
  elsif new.outcome = 'guest' and new.guest_id is not null
   and (new.guest_reward->>'finished')::boolean is true then
   perform dm_private.team_score(new.guest_id,'duel','duel',new.id);
  end if;
  return new;
 end if;

 if new.host_answers is not null
  and (dm_private.duel_score(new.questions,new.host_answers)->>'correct')::int >= 6 then
  perform dm_private.team_score(new.host_id,'duel','duel',new.id);
 end if;
 if new.guest_id is not null and new.guest_answers is not null
  and (dm_private.duel_score(new.questions,new.guest_answers)->>'correct')::int >= 6 then
  perform dm_private.team_score(new.guest_id,'duel','duel',new.id);
 end if;
 return new;
end $$;
