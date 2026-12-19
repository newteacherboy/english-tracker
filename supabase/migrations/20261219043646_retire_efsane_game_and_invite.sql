-- Leave historical profiles and earned rewards intact. No scheduled work.
drop function if exists public.dm_efsane_play(uuid,text,uuid,integer,jsonb);
drop function if exists public.dm_efsane_invite(text,text,uuid);
notify pgrst,'reload schema';
