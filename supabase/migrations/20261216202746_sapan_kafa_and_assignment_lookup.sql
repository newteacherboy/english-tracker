set local lock_timeout='2s';
do $fix$
declare prev text;
begin
 select pg_get_constraintdef(oid) into strict prev from pg_constraint where conrelid='dm_ad_rewards.premium_offers'::regclass and conname='premium_offers_game_check' and contype='c';
 if position('''sapan-firtinasi''' in prev)=0 then
  if prev not like 'CHECK (%)' then raise exception 'Unexpected game check'; end if;
  alter table dm_ad_rewards.premium_offers drop constraint premium_offers_game_check;
  execute format('alter table dm_ad_rewards.premium_offers add constraint premium_offers_game_check CHECK ((%s) OR game = %L)',substring(prev from 7),'sapan-firtinasi');
 end if;
end $fix$;
create index if not exists assignment_status_student_lookup on public.assignment_status(student_id,assignment_id);
create index if not exists assignments_teacher_created_lookup on public.assignments(teacher_id,created_at desc);
create index if not exists dm_kafa_open_deadline on public.dm_live_duels(matched_at) where mode='kafa' and status='matched';
do $job$
begin
 if not exists(select 1 from cron.job where jobname='dm_kafa_new_match_timeout') then
 perform cron.schedule('dm_kafa_new_match_timeout','* * * * *',format($task$
  with expired as (
    select id from public.dm_live_duels where mode='kafa' and status='matched'
     and matched_at >= %L::timestamptz and matched_at <= now()-interval '15 minutes'
     and finished_at is null and outcome is null and (host_answers is null or guest_answers is null)
     order by matched_at limit 50 for update skip locked
  )
  update public.dm_live_duels d set status='cancelled' from expired e where d.id=e.id and d.status='matched';
 $task$,clock_timestamp()));
 end if;
end $job$;do $test$ declare ok boolean; cond text; begin select pg_get_expr(conbin,conrelid) into cond from pg_constraint where conname='premium_offers_game_check' and conrelid='dm_ad_rewards.premium_offers'::regclass; execute format('select bool_and((%s) = expected) from (values (''sapan-firtinasi'',true),(''sapan-duel'',true),(''word-goal'',true),(''unknown'',false)) x(game,expected)',cond) into ok; if ok is not true then raise exception 'check failed';end if;end $test$;
