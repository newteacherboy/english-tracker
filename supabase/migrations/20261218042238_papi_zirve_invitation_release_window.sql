-- Align the seven-day invitation with its client rollout. The ski game's unlock is independent.
do $period$
declare
  definition text:=pg_get_functiondef('public.dm_zirve_invite(text,text,uuid)'::regprocedure);
begin
  if position('2026-12-18T01:25:00+03:00' in definition)=0 then
    raise exception 'Unexpected launch window';
  end if;
  execute replace(definition,'2026-12-18T01:25:00+03:00','2026-12-18T07:25:00+03:00');
end $period$;
