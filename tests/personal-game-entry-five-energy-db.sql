-- Run after deployment/personal-game-entry-five-energy.sql. No fixture data survives.
BEGIN;
DO $qa$
DECLARE actor uuid:=gen_random_uuid(); rid uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); reply jsonb; wallet int;
BEGIN
 IF has_function_privilege('anon','public.dm_personal_game_entry(uuid,text,uuid)','EXECUTE')
 OR has_function_privilege('authenticated','public.dm_personal_game_entry(uuid,text,uuid)','EXECUTE') THEN
   RAISE EXCEPTION 'Personal API exposed'; END IF;
 INSERT INTO public.students(id,username,password_hash,status,role,energy,energy_max,energy_updated_at)
 VALUES(actor,'entry-qa-'||actor,'not-a-login','approved','student',10,25,now());
 reply:=public.dm_personal_game_entry(actor,'farm',rid);
 IF reply->>'ok'<>'true' OR (reply->>'energy')::int<>5 THEN RAISE EXCEPTION 'Wrong entry: %',reply; END IF;
 reply:=public.dm_personal_game_entry(actor,'farm',rid);
 IF reply->>'duplicate'<>'true' OR (reply->>'energy')::int<>5 THEN RAISE EXCEPTION 'Duplicate charge: %',reply; END IF;
 reply:=public.dm_personal_game_entry(actor,'balikci',other);
 IF reply->>'ok'<>'true' OR (reply->>'energy')::int<>0 THEN RAISE EXCEPTION 'Exact five balance rejected: %',reply; END IF;
 reply:=public.dm_personal_game_entry(actor,'farm',gen_random_uuid());
 IF reply->>'ok'<>'false' OR reply->>'code'<>'energy' THEN RAISE EXCEPTION 'Insufficient energy allowed: %',reply; END IF;
 SELECT energy INTO wallet FROM public.students WHERE id=actor;
 IF wallet<>0 OR (SELECT count(*) FROM public.energy_transactions WHERE student_id=actor AND change_amount=-5)<>2 THEN
  RAISE EXCEPTION 'Unexpected balance or transaction count'; END IF;
 -- Teacher mode must not be able to call the personal admission.
 reply:=public.dm_personal_game_entry(gen_random_uuid(),'farm',gen_random_uuid());
 IF reply->>'ok'<>'false' THEN RAISE EXCEPTION 'Unknown actor accepted'; END IF;
 -- A real new Kartopu run debits once, while repeating its run ID does not.
 UPDATE public.students SET energy=10,energy_updated_at=now() WHERE id=actor;
 rid:=gen_random_uuid();
 reply:=public.dm_kartopu_play(actor,'start',rid);
 IF reply->>'ok'<>'true' OR (reply->>'energy')::int<>5 THEN RAISE EXCEPTION 'Kartopu fee: %',reply; END IF;
 reply:=public.dm_kartopu_play(actor,'start',rid);
 IF reply->>'ok'<>'true' OR (SELECT energy FROM public.students WHERE id=actor)<>5 THEN RAISE EXCEPTION 'Kartopu retry charged twice'; END IF;
END $qa$;
ROLLBACK;
