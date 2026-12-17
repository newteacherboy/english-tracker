-- Test synthetic users in an isolated transaction, raising an exception to discard the entire block.
begin;
do $test$
declare a uuid; r uuid; b jsonb; p jsonb; rec jsonb; x numeric; g numeric; k int; j int; v uuid;
begin
 begin
  insert into dm_private.zirve_launch(singleton) values(true) on conflict do nothing;
  for j in 1..7 loop
    a:=gen_random_uuid(); r:=gen_random_uuid();
    insert into public.students(id,username,password_hash,status,role) values(a,'snowtest'||left(a::text,8),'!','approved','student');
    insert into public.extra_data(student_id,key_name,value) values(a,'yo','{"totalXp":0,"altin":0}');
    if j=1 then
      update dm_private.zirve_launch set starts_at=clock_timestamp();
      if public.dm_zirve_play(a,'start',r,1,null)->>'code' is distinct from 'early' or exists(select from dm_private.zirve_profiles where student_id=a) then raise exception 'early';end if;
      update dm_private.zirve_launch set starts_at=clock_timestamp()-interval '8 days';
    end if;
    b:=public.dm_zirve_play(a,'start',r,1,null);
    k:=(b->>'seed')::integer;
    if b->>'remaining' is distinct from '0' or (public.dm_zirve_play(a,'start',r,1,null)->>'seed')::int is distinct from k then raise exception 'start';end if;
    if public.dm_zirve_play(a,'start',gen_random_uuid(),1,null)->>'code' is distinct from 'limit' then raise exception 'free cap';end if;
    update dm_private.zirve_runs set started_at=clock_timestamp()-interval '80 seconds' where student_id=a;
    select (value->>'totalXp')::numeric,(value->>'altin')::numeric into x,g from public.extra_data where student_id=a and key_name='yo';
    rec:=jsonb_build_object('seed',k,'ticks',3500-100*j,'won',true,'hits',case when j=7 then 1 else 0 end,'coins',15);
    b:=public.dm_zirve_play(a,'finish',r,1,rec);
    p:=b->'leaders';
    if jsonb_array_length(p) is distinct from least(5,j) or (j<=6 and p#>>'{0,me}' is distinct from 'true') or p#>>'{0,stars}' is distinct from '3' then raise exception 'ordering';end if;
    if j=1 then
      b:=public.dm_zirve_play(a,'finish',r,1,rec);
      if (b#>>'{yo,totalXp}')::numeric is distinct from x+300 or (b#>>'{yo,altin}')::numeric is distinct from g+100
         or public.dm_competitive_xp(a,date_trunc('week',now() at time zone 'Europe/Istanbul')::date) is distinct from 300::numeric then raise exception 'credit';end if;
      if (select count(*) from public.dm_game_reward_runs where student_id=a)<>1 then raise exception 'duplicate';end if;
      for s in 1..2 loop
        update dm_private.zirve_profiles set today=today-1 where student_id=a;
        v:=gen_random_uuid();b:=public.dm_zirve_play(a,'start',v,s,null);
        update dm_private.zirve_runs set started_at=clock_timestamp()-interval '80 seconds' where student_id=a and run_id=v;
        b:=public.dm_zirve_play(a,'finish',v,s,jsonb_build_object('seed',b->'seed','ticks',3800,'won',s=1,'hits',case when s=1 then 0 else 3 end,'coins',2));
        if s=1 and (b#>>'{receipt,xp}' is distinct from '200' or jsonb_array_length(b->'leaders')<>1 or b#>>'{leaders,0,stars}' is distinct from '3') then raise exception 'best';end if;
        if s=2 and (b#>>'{receipt,xp}' is distinct from '0' or b->'leaders' is distinct from '[]'::jsonb) then raise exception 'loss';end if;
      end loop;
    end if;
  end loop;
  raise exception using errcode='ZZ301',message='discard synthetic test data';
 exception when sqlstate 'ZZ301' then null;
 end;
end
$test$;
select 'gate, quota, idempotency, league, stages and top five OK' as tests;
rollback;
