-- Allow trusted server-side AI evaluation in papi-chat to accept natural/creative
-- student answers that don't match the static keyword list while preserving min-word rules.
do $migration$
declare definition text;
begin
 select pg_get_functiondef('public.dm_papi_dialogue(uuid,text,jsonb)'::regprocedure) into definition;
 if strpos(definition, 'aiAccepted') = 0 then
  if strpos(definition, 'if accepted and words<minimum then') = 0 then
   raise exception 'Unexpected dm_papi_dialogue definition';
  end if;
  definition := replace(
   definition,
   'if accepted and words<minimum then',
   'if not accepted and coalesce((arg->>''aiAccepted'')::boolean,false) then accepted:=true; end if;' || chr(10) || '  if accepted and words<minimum then'
  );
  execute definition;
 end if;
end $migration$;
