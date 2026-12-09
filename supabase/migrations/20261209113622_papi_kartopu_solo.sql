begin;

create table dm_private.kartopu_progress (
  student_id uuid primary key references public.students(id) on delete cascade,
  reward_day date not null,
  plays integer not null default 0,
  stage integer not null default 0,
  unit integer not null default 0,
  word_key text not null default '',
  run_id uuid,
  started_at timestamptz,
  issued_at timestamptz,
  question jsonb,
  correct integer not null default 0,
  wrong integer not null default 0,
  last_question uuid,
  last_reply jsonb
);
alter table dm_private.kartopu_progress enable row level security;
revoke all on dm_private.kartopu_progress from public, anon, authenticated;
grant select, insert, update on dm_private.kartopu_progress to service_role;

create view dm_private.kartopu_catalog with (security_invoker = true) as
select distinct on (stage, word_key) stage, unit, word_key, en, tr
from (
  select class_no as stage, coalesce(unit_no,0) as unit, lower(btrim(english)) as word_key,
    btrim(english) as en, btrim(turkish) as tr
  from public.word_bank where active and class_no between 1 and 10
  union all
  select array_position(array['A1','A2','B1','B2'],upper(l.level))+10, 0,
    lower(btrim(v.key)), btrim(v.key), btrim(v.value->>'tr')
  from public.lesson_topics l
  cross join lateral jsonb_each(case when jsonb_typeof(l.content->'kelimeSozlugu')='object'
    then l.content->'kelimeSozlugu' else '{}'::jsonb end) v
  where upper(l.level) in ('A1','A2','B1','B2')
) words
where length(en) between 1 and 95 and length(tr) between 1 and 120
order by stage, word_key, unit, tr, en;
revoke all on dm_private.kartopu_catalog from public, anon, authenticated;
grant select on dm_private.kartopu_catalog to service_role;

create function dm_private.kartopu_question(p_stage integer, p_unit integer, p_word text)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare
  word record;
  distractor text;
begin
  select * into word from dm_private.kartopu_catalog
    where (stage,unit,word_key)>(p_stage,p_unit,p_word)
    order by stage,unit,word_key limit 1;
  if not found then return null; end if;
  -- Prefer a distractor from the same unit and avoid alternate translations of the word.
  select b.tr into distractor from dm_private.kartopu_catalog b
  where b.stage=word.stage and b.word_key<>word.word_key and length(b.tr)<=65
    and lower(b.tr)<>lower(word.tr)
    and strpos(lower(word.tr),lower(b.tr))=0 and strpos(lower(b.tr),lower(word.tr))=0
  order by (b.unit=word.unit) desc, md5(b.word_key||word.word_key) limit 1;
  if distractor is null then return null; end if;
  return jsonb_build_object('id',gen_random_uuid(),'en',word.en,'tr',word.tr,
    'stage',word.stage,'unit',word.unit,'key',word.word_key,
    'options',case when random()<0.5 then jsonb_build_array(word.tr,distractor)
      else jsonb_build_array(distractor,word.tr) end);
end $$;
revoke all on function dm_private.kartopu_question(integer,integer,text) from public, anon, authenticated;
grant execute on function dm_private.kartopu_question(integer,integer,text) to service_role;

create function public.dm_kartopu_play(
  p_actor uuid, p_op text, p_run uuid default null, p_question uuid default null, p_pick integer default null
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  player public.students;
  state dm_private.kartopu_progress;
  today date := (now() at time zone 'Europe/Istanbul')::date;
  day text := today::text;
  opens_at constant timestamptz := '2026-12-13 16:00:00+03';
  plan text;
  cap integer;
  access jsonb;
  reply jsonb := '{}'::jsonb;
  graded jsonb;
  good boolean;
  balance jsonb;
  revision bigint;
begin
  select * into player from public.students where id=p_actor and role='student'
    and status='approved' and frozen_at is null for update;
  if not found or coalesce(player.profile->>'teacher_portal_guest','false')='true' then
    return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
  end if;
  plan := public.dm_plan(p_actor,'student');
  cap := case plan when 'premium_pro' then null when 'pro' then 5 else 2 end;
  if now()<opens_at and plan is distinct from 'premium_pro' then
    return jsonb_build_object('ok',false,'code','early','launchAt',opens_at,'serverNow',now(),
      'message','Erken erişim Premium Pro ile açılır.');
  end if;
  select * into state from dm_private.kartopu_progress where student_id=p_actor for update;
  if not found then
    state.reward_day:=today; state.plays:=0; state.stage:=0; state.unit:=0; state.word_key:='';
  elsif state.reward_day<>today then
    state.reward_day:=today; state.plays:=0;
  end if;
  access := jsonb_build_object('ok',true,'plan',plan,'remaining',
    case when cap is not null then greatest(0,cap-state.plays) end,'launchAt',opens_at,'serverNow',now());
  if p_op='status' then return access; end if;
  if p_run is null then return jsonb_build_object('ok',false,'message','Geçersiz oturum.'); end if;

  if p_op='start' then
    if state.run_id=p_run then
      if state.started_at<=now()-interval '2 hours' or state.question is null then
        return jsonb_build_object('ok',false,'message','Bu tur sona erdi.');
      end if;
      return access||jsonb_build_object('question',state.question-array['tr','key','unit'],
        'correctCount',state.correct,'wrongCount',state.wrong,'runXp',state.correct*3);
    end if;
    if cap is not null and state.plays>=cap then
      return access||jsonb_build_object('ok',false,'code','limit','message','Bugünkü oyun hakkın doldu.');
    end if;
    if state.started_at>clock_timestamp()-interval '1 second' then
      return jsonb_build_object('ok',false,'message','Yeni tur için bir saniye bekle.');
    end if;
    state.question:=dm_private.kartopu_question(state.stage,state.unit,state.word_key);
    if state.question is null and state.stage>=14 then
      state.stage:=0;state.unit:=0;state.word_key:='';
      state.question:=dm_private.kartopu_question(0,0,'');
    end if;
    if state.question is null then return jsonb_build_object('ok',false,'message','Kelime havuzu yüklenemedi.'); end if;
    if cap is not null then state.plays:=state.plays+1; end if;
    state.run_id:=p_run; state.started_at:=clock_timestamp(); state.issued_at:=state.started_at;
    state.correct:=0; state.wrong:=0; state.last_question:=null; state.last_reply:=null;
  elsif p_op='answer' then
    if state.run_id is distinct from p_run or state.started_at<=now()-interval '2 hours' then
      return jsonb_build_object('ok',false,'message','Oyun oturumunun süresi doldu. Yeni tur aç.');
    end if;
    if p_question=state.last_question and state.last_reply is not null then
      return state.last_reply||jsonb_build_object('duplicate',true);
    end if;
    if p_question is null or p_question::text is distinct from state.question->>'id'
        or p_pick is null or p_pick not between 0 and 1 then
      return jsonb_build_object('ok',false,'message','Bu soru artık açık değil.');
    end if;
    if state.issued_at>clock_timestamp()-interval '650 milliseconds' then
      return jsonb_build_object('ok',false,'code','wait','message','Atış hazırlanıyor.');
    end if;
    graded:=state.question;
    good:=(graded->'options'->>p_pick)=graded->>'tr';
    state.stage:=(graded->>'stage')::integer;
    state.unit:=(graded->>'unit')::integer;
    state.word_key:=graded->>'key';
    if good then
      state.correct:=state.correct+1;
      insert into public.extra_data(student_id,key_name,value)
        values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(player.gold,0)))
        on conflict(student_id,key_name) do nothing;
      select value into balance from public.extra_data where student_id=p_actor and key_name='yo' for update;
      revision:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((balance->>'guncelleme')::bigint,0)+1);
      balance:=balance||jsonb_build_object('totalXp',coalesce((balance->>'totalXp')::numeric,0)+3,
          'guncelleme',revision,'dmRewardVersion',revision,'dmProgressProtocol',1);
      balance:=jsonb_set(balance,'{xpGun}',case when balance#>>'{xpGun,tarih}'=day then balance->'xpGun'
          else jsonb_build_object('tarih',day,'xp',0) end);
      balance:=jsonb_set(balance,'{xpGun,xp}',to_jsonb(coalesce((balance#>>'{xpGun,xp}')::numeric,0)+3));
      balance:=jsonb_set(balance,'{log}',coalesce(balance->'log','{}'));
      balance:=jsonb_set(balance,array['log',day],to_jsonb(coalesce((balance#>>array['log',day])::numeric,0)+3));
      update public.extra_data set value=balance,updated_at=now() where student_id=p_actor and key_name='yo';
      insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
        values(p_actor,'kartopu:'||p_run::text||':'||day,'papi-kartopu',least(state.stage,10),'{}',3,0)
        on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+excluded.xp;
      reply:=jsonb_build_object('yo',balance);
    else
      state.wrong:=state.wrong+1;
    end if;
    if state.wrong<2 then state.question:=dm_private.kartopu_question(state.stage,state.unit,state.word_key);
    else state.question:=null; end if;
    state.last_question:=p_question;
    state.issued_at:=clock_timestamp();
    reply:=reply||jsonb_build_object('correct',good,'answer',graded->>'tr','xp',case when good then 3 else 0 end,
      'done',state.question is null,'complete',state.question is null and state.wrong<2);
  else
    return jsonb_build_object('ok',false,'message','Geçersiz işlem.');
  end if;

  reply:=access||reply||jsonb_build_object('remaining',case when cap is not null then greatest(0,cap-state.plays) end,
    'question',state.question-array['tr','key','unit'],'correctCount',state.correct,'wrongCount',state.wrong,'runXp',state.correct*3);
  if p_op='answer' then state.last_reply:=reply; end if;

  insert into dm_private.kartopu_progress(student_id,reward_day,plays,stage,unit,word_key,run_id,started_at,
    issued_at,question,correct,wrong,last_question,last_reply)
  values(p_actor,state.reward_day,state.plays,state.stage,state.unit,state.word_key,state.run_id,state.started_at,
    state.issued_at,state.question,state.correct,state.wrong,state.last_question,state.last_reply)
  on conflict(student_id) do update
  set reward_day=excluded.reward_day,plays=excluded.plays,stage=excluded.stage,unit=excluded.unit,
    word_key=excluded.word_key,run_id=excluded.run_id,started_at=excluded.started_at,issued_at=excluded.issued_at,
    question=excluded.question,correct=excluded.correct,wrong=excluded.wrong,last_question=excluded.last_question,last_reply=excluded.last_reply;
  return reply;
end $$;
revoke all on function public.dm_kartopu_play(uuid,text,uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.dm_kartopu_play(uuid,text,uuid,uuid,integer) to service_role;
commit;
