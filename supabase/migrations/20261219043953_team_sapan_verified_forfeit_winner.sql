create or replace function dm_private.team_sapan_finished()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.state is distinct from 'finished' or old.state is not distinct from 'finished' then return new;end if;
 if (new.forfeit_side='guest' and new.host_round>0 and new.host_score>0) or (new.forfeit_side is null and new.host_score>new.guest_score) then
  perform dm_private.team_score(new.host_id,'duel','sapan-duel',new.id);
 elsif new.guest_id is not null and ((new.forfeit_side='host' and new.guest_round>0 and new.guest_score>0) or (new.forfeit_side is null and new.guest_score>new.host_score)) then
  perform dm_private.team_score(new.guest_id,'duel','sapan-duel',new.id);
 end if;
 return new;
end $$;
