-- Game RPCs run as service_role and check the chest benefit before calculating daily limits.
grant execute on function dm_private.chest_play(uuid) to service_role;
do $check$
begin
  if not has_function_privilege('service_role','dm_private.chest_play(uuid)','execute')
     or has_function_privilege('anon','dm_private.chest_play(uuid)','execute')
     or has_function_privilege('authenticated','dm_private.chest_play(uuid)','execute') then
    raise exception 'Unexpected permissions for game benefit check';
  end if;
end $check$;
