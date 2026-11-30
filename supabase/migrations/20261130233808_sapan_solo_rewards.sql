begin;

create table dm_private.sapan_solo_runs (
  id uuid primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  started_at timestamptz not null default now(),
  grade integer not null,
  question jsonb not null,
  seen text[] not null,
  correct_count integer not null default 0,
  last_question uuid,
  last_reply jsonb
);

alter table dm_private.sapan_solo_runs enable row level security;
revoke all on dm_private.sapan_solo_runs from public,anon,authenticated;
grant select,insert,update on dm_private.sapan_solo_runs to service_role;

create function public.dm_sapan_solo_play(
  p_actor uuid, p_run uuid, p_question uuid default null, p_pick integer default null
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  student public.students;
  run dm_private.sapan_solo_runs;
  access jsonb;
  next_question jsonb;
  balance jsonb;
  revision bigint;
  day text := to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
  grade integer;
begin
  select * into student from public.students where id=p_actor and role='student'
    and status='approved' and frozen_at is null for update;
  if not found or coalesce(student.profile->>'teacher_portal_guest','false')='true' then
    return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
  end if;
  if p_run is null then return jsonb_build_object('ok',false,'message','Geçersiz oyun oturumu.');end if;

  select * into run from dm_private.sapan_solo_runs where id=p_run and student_id=p_actor for update;
  if p_question is null then
    access := public.dm_sapan_access(p_actor,case when run.id is null then p_run else null end);
    if not (access->>'ok')::boolean then return access;end if;
    if run.id is null then
      grade := greatest(1,least(8,coalesce(student.selected_class,student.class_no,5)));
      next_question := public.dm_surf_question(grade,0,'{}');
      insert into dm_private.sapan_solo_runs(id,student_id,grade,question,seen)
        values(p_run,p_actor,grade,next_question,array[lower(next_question->>'en')]);
    else
      next_question := run.question;
    end if;
    return access||jsonb_build_object('question',public.dm_surf_client_question(next_question));
  end if;

  if run.id is null or run.started_at<clock_timestamp()-interval '2 hours' then
    return jsonb_build_object('ok',false,'message','Oyun oturumunun süresi doldu.');
  end if;
  if p_question=run.last_question then return run.last_reply;end if;
  if p_question::text<>run.question->>'id' or p_pick is null or p_pick not between 0 and 2 or
     (run.question->'options'->>p_pick) is distinct from (run.question->>'tr') then
    return jsonb_build_object('ok',false,'message','Atışın cevabı doğrulanamadı.');
  end if;
  if run.started_at>clock_timestamp()-make_interval(secs=>run.correct_count+1) then
    return jsonb_build_object('ok',false,'retry',true,'message','Atış doğrulanıyor…');
  end if;

  next_question := public.dm_surf_question(run.grade,run.correct_count+1,run.seen);
  insert into public.extra_data(student_id,key_name,value)
    values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(student.gold,0)))
    on conflict(student_id,key_name) do nothing;
  select value into balance from public.extra_data where student_id=p_actor and key_name='yo' for update;
  revision := greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((balance->>'guncelleme')::bigint,0)+1);
  balance := balance||jsonb_build_object('totalXp',coalesce((balance->>'totalXp')::numeric,0)+5,
    'guncelleme',revision,'dmRewardVersion',revision,'dmProgressProtocol',1);
  balance := jsonb_set(balance,'{xpGun}',case when balance#>>'{xpGun,tarih}'=day then balance->'xpGun'
    else jsonb_build_object('tarih',day,'xp',0) end);
  balance := jsonb_set(balance,'{xpGun,xp}',to_jsonb(coalesce((balance#>>'{xpGun,xp}')::numeric,0)+5));
  balance := jsonb_set(balance,'{log}',coalesce(balance->'log','{}'));
  balance := jsonb_set(balance,array['log',day],to_jsonb(coalesce((balance#>>array['log',day])::numeric,0)+5));
  update public.extra_data set value=balance,updated_at=now() where student_id=p_actor and key_name='yo';
  insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
    values(p_actor,'sapan-solo:'||p_run::text||':'||day,'sapan-firtinasi',run.grade,'{}',5,0)
    on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+5;

  access := jsonb_build_object('ok',true,'xp',5,'yo',balance,'question',public.dm_surf_client_question(next_question));
  update dm_private.sapan_solo_runs set correct_count=run.correct_count+1,
    question=next_question,seen=run.seen[greatest(1,cardinality(run.seen)-118):]||lower(next_question->>'en'),
    last_question=p_question,last_reply=access where id=p_run;
  return access;
end $$;

revoke all on function public.dm_sapan_solo_play(uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.dm_sapan_solo_play(uuid,uuid,uuid,integer) to service_role;

commit;
