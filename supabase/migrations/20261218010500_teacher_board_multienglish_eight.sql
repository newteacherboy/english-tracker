DO $body$
DECLARE definition text := pg_get_functiondef('public.dm_board_remote(uuid,text,text,integer,jsonb)'::regprocedure);
BEGIN
 IF position('''8'',''8m'',''9''' in definition)>0 THEN
   EXECUTE replace(definition,'''8'',''8m'',''9''','''8'',''8c'',''8m'',''9''');
 ELSIF position('''8c''' in definition)=0 THEN
   RAISE EXCEPTION 'Unexpected dm_board_remote book list';
 END IF;
END $body$;
