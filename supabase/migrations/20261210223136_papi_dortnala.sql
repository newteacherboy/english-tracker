-- One server-owned attempt per race. Counts and rewards survive reloads and device changes.
create table public.dm_dortnala_runs (
  student_id uuid not null references public.students(id) on delete cascade,
  run_id uuid not null,
  level_no integer not null check (level_no between 0 and 11),
  started_at timestamptz not null,
  paused_at timestamptz,
  pause_seconds double precision not null default 0,
  deck jsonb not null,
  rivals jsonb not null,
  step_no integer not null default 0,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  last_answer jsonb,
  result text check (result in ('win','errors','rival','quit')),
  winner integer,
  elapsed_at_finish double precision,
  primary key (student_id,run_id)
);
create index dm_dortnala_starts on public.dm_dortnala_runs(student_id,started_at desc);
create index dm_dortnala_wins on public.dm_dortnala_runs(student_id,started_at desc) where result='win';
alter table public.dm_dortnala_runs enable row level security;
revoke all on public.dm_dortnala_runs from public,anon,authenticated;
grant select,insert,update on public.dm_dortnala_runs to service_role;

create or replace function public.dm_arcade_xp_claim(p_actor uuid, p_receipts jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v jsonb;
  gained integer;
  earned_gold integer;
  version bigint;
  local_now timestamp := now() at time zone 'Europe/Istanbul';
  day_key text := to_char(local_now, 'YYYY-MM-DD');
  week_key text := to_char(local_now, 'IYYY') || '-H' || extract(week from local_now)::int;
  week_xp numeric;
begin
  if not exists (
    select 1 from public.students where id=p_actor and role='student'
      and status='approved' and frozen_at is null and username<>'dijimedu_demo'
  ) then return jsonb_build_object('xp',0,'eligible',false); end if;

  select value into v from public.extra_data
  where student_id=p_actor and key_name='yo' for update;
  if not found then raise exception 'Student progress is required'; end if;

  with inserted as (
    insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
    select p_actor, receipt.key, receipt.game, 0, '{}'::integer[], receipt.xp, case when receipt.game = 'dortnala' then 50 else 0 end
    from jsonb_to_recordset(p_receipts) as receipt(key text, game text, xp integer)
    where (receipt.game in ('vinc','balikci') and receipt.xp between 5 and 49)
       or (receipt.game = 'kafa' and receipt.xp = 150 and receipt.key like 'arcade:kafa:%')
       or (receipt.game = 'dortnala' and receipt.xp = 300 and receipt.key like 'arcade:dortnala:%')
    on conflict (student_id,run_id) do nothing
    returning xp,gold
  )
  select coalesce(sum(xp),0),coalesce(sum(gold),0) into gained,earned_gold from inserted;
  if gained=0 then return jsonb_build_object('xp',0,'yo',v); end if;

  version := greatest(
    floor(extract(epoch from clock_timestamp())*1000)::bigint,
    coalesce((v->>'guncelleme')::bigint,0)+1,
    coalesce((v->>'dmRewardVersion')::bigint,0)+1
  );
  v := v || jsonb_build_object(
    'totalXp', coalesce((v->>'totalXp')::numeric,0)+gained,
    'guncelleme',version,'dmRewardVersion',version,'dmProgressProtocol',1
  );
  if earned_gold>0 then v := jsonb_set(v,'{altin}',to_jsonb(coalesce((v->>'altin')::numeric,0)+earned_gold)); end if;
  v := jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day_key then v->'xpGun' else jsonb_build_object('tarih',day_key,'xp',0) end);
  v := jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+gained));
  v := jsonb_set(v,'{log}',coalesce(v->'log','{}'));
  v := jsonb_set(v,array['log',day_key],to_jsonb(coalesce((v#>>array['log',day_key])::numeric,0)+gained));
  week_xp := case when v#>>'{lig,hafta}'=week_key then coalesce((v#>>'{lig,xp}')::numeric,0) else 0 end;
  v := jsonb_set(v,'{lig}',coalesce(v->'lig','{}') || jsonb_build_object('hafta',week_key,'xp',week_xp+gained));
  update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
  if earned_gold>0 then
    update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric),gold=(v->>'altin')::numeric where id=p_actor;
    return jsonb_build_object('xp',gained,'gold',earned_gold,'yo',v);
  end if;
  update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric) where id=p_actor;
  return jsonb_build_object('xp',gained,'yo',v);
end;
$$;
revoke all on function public.dm_arcade_xp_claim(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.dm_arcade_xp_claim(uuid,jsonb) to service_role;

create function public.dm_dortnala(p_actor uuid, p_action text, p_run uuid, p_step integer, p_choice integer, p_bank jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_run public.dm_dortnala_runs;
  v_plan text;
  v_limit integer;
  v_used integer;
  v_level integer;
  v_now timestamptz;
  v_today timestamptz;
  v_elapsed double precision;
  v_rival integer;
  v_deck jsonb;
  v_question jsonb;
  v_pick jsonb;
  v_response jsonb;
  v_wallet jsonb;
begin
  if not exists (
    select 1 from public.students where id=p_actor and role='student' and status='approved'
      and frozen_at is null and lower(username)<>'dijimedu_demo'
  ) then return jsonb_build_object('ok',false,'status',403,'mesaj','Kişisel öğrenci hesabı gerekli.'); end if;

  perform pg_advisory_xact_lock(hashtextextended('dortnala:'||p_actor::text,0));
  v_now := clock_timestamp();
  v_today := date_trunc('day',v_now at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  v_plan := public.dm_plan(p_actor,'student');
  v_limit := case v_plan when 'premium_pro' then null when 'pro' then 5 else 2 end;
  select count(*) into v_used from public.dm_dortnala_runs where student_id=p_actor and started_at>=v_today;
  select (level_no+1)%12 into v_level from public.dm_dortnala_runs
    where student_id=p_actor and result='win' order by started_at desc limit 1;
  v_level := coalesce(v_level,0);
  v_response := jsonb_build_object('ok',true,'plan',v_plan,'limit',v_limit,'used',v_used,'nextLevel',v_level);
  if p_action='status' then return v_response; end if;

  select * into v_run from public.dm_dortnala_runs where student_id=p_actor and run_id=p_run;
  if not found then
    if p_action<>'start' then return jsonb_build_object('ok',false,'status',404,'mesaj','Yarış bulunamadı.'); end if;
    if v_limit is not null and v_used>=v_limit then return v_response||jsonb_build_object('limited',true); end if;
    if coalesce(jsonb_array_length(p_bank->v_level),0)<>12 then raise exception 'Dörtnala word bank is incomplete'; end if;

    -- Assign all answer orders once. The API only exposes the current prompt and its choices.
    with words as (select value pair from jsonb_array_elements(p_bank->v_level)),
    choices as (
      select w.pair,
        (select jsonb_agg(answer order by random())
         from (
           select w.pair->>1 answer
           union all
           select * from (select o.pair->>1 from words o where o.pair<>w.pair order by random() limit 3) others
         ) options) options
      from words w
    )
    select jsonb_agg(jsonb_build_object('word',pair->>0,'answer',pair->>1,'choices',options) order by random())
    into v_deck from choices;

    update public.dm_dortnala_runs set result='quit' where student_id=p_actor and result is null;
    insert into public.dm_dortnala_runs(student_id,run_id,level_no,started_at,deck,rivals)
    select p_actor,p_run,v_level,v_now,v_deck,
      jsonb_agg(jsonb_build_array(1.5+i*.64+random()*.5,1.55+i*.13+random()*.78) order by i)
    from generate_series(0,2) as racers(i)
    returning * into v_run;
    v_response := v_response||jsonb_build_object('used',v_used+1);
  end if;

  v_elapsed := greatest(0,extract(epoch from coalesce(v_run.paused_at,v_now)-v_run.started_at)-v_run.pause_seconds);
  if v_run.result is null then
    if v_run.started_at<v_now-interval '12 hours' or p_action='quit' then
      v_run.result := 'quit';
    elsif v_run.wrong_count>0 then
      select i::integer into v_rival from jsonb_array_elements(v_run.rivals) with ordinality r(pair,i)
        where (pair->>0)::double precision+11*(pair->>1)::double precision<=v_elapsed
        order by (pair->>0)::double precision+11*(pair->>1)::double precision limit 1;
      if v_rival is not null then
        v_run.result := 'rival';
        v_run.winner := v_rival;
      end if;
    end if;

    if v_run.result is null then
      if p_action='pause' and v_run.paused_at is null then
        v_run.paused_at := v_now;
      elsif p_action='resume' and v_run.paused_at is not null then
        v_run.pause_seconds := v_run.pause_seconds+extract(epoch from v_now-v_run.paused_at);
        v_run.paused_at := null;
      elsif p_action='answer' and p_step=v_run.step_no then
        if v_run.paused_at is not null then return jsonb_build_object('ok',false,'status',409,'mesaj','Önce yarışa devam et.'); end if;
        v_question := v_run.deck->v_run.step_no;
        v_pick := v_question->'choices'->p_choice;
        if v_pick is null then return jsonb_build_object('ok',false,'status',400,'mesaj','Geçerli bir şık seç.'); end if;
        v_run.last_answer := jsonb_build_object('step',p_step,'choice',p_choice,'answer',v_question->'answer','right',v_pick=v_question->'answer');
        v_run.step_no := v_run.step_no+1;
        if v_pick=v_question->'answer' then
          v_run.correct_count := v_run.correct_count+1;
          if v_run.correct_count=12 then
            v_run.result := 'win';
            v_response := v_response||jsonb_build_object('nextLevel',(v_run.level_no+1)%12);
            insert into public.extra_data(student_id,key_name,value)
              select id,'yo',jsonb_build_object('totalXp',coalesce(xp,0),'altin',coalesce(gold,0))
              from public.students where id=p_actor on conflict (student_id,key_name) do nothing;
            v_wallet := public.dm_arcade_xp_claim(p_actor,jsonb_build_array(
              jsonb_build_object('key','arcade:dortnala:'||p_run::text,'game','dortnala','xp',300)
            ));
          end if;
        else
          v_run.wrong_count := v_run.wrong_count+1;
          if v_run.wrong_count=2 then v_run.result := 'errors';
          else
            select jsonb_agg(choice order by random()) into v_pick from jsonb_array_elements(v_question->'choices') choice;
            v_run.deck := v_run.deck||jsonb_build_array(jsonb_set(v_question,'{choices}',v_pick));
          end if;
        end if;
      end if;
    end if;
    if v_run.result is not null then v_run.elapsed_at_finish := v_elapsed; end if;

    if p_action not in ('sync','start') or v_run.result is not null then
      update public.dm_dortnala_runs set paused_at=v_run.paused_at,pause_seconds=v_run.pause_seconds,
        deck=v_run.deck,step_no=v_run.step_no,correct_count=v_run.correct_count,wrong_count=v_run.wrong_count,
        last_answer=v_run.last_answer,result=v_run.result,winner=v_run.winner,elapsed_at_finish=v_run.elapsed_at_finish
      where student_id=p_actor and run_id=p_run;
    end if;
  end if;

  if v_run.result is null then v_question := (v_run.deck->v_run.step_no)-'answer';
  else v_question := null; end if;
  if v_run.result='win' and v_wallet is null then
    select jsonb_build_object('yo',value) into v_wallet from public.extra_data where student_id=p_actor and key_name='yo';
  end if;
  return v_response||jsonb_build_object(
    'run',v_run.run_id,'level',v_run.level_no,'step',v_run.step_no,'question',v_question,
    'correct',v_run.correct_count,'wrong',v_run.wrong_count,'rivals',v_run.rivals,'paused',v_run.paused_at is not null,
    'elapsed',coalesce(v_run.elapsed_at_finish,v_elapsed),'result',v_run.result,'winner',v_run.winner,
    'graded',case when p_action='answer' and (v_run.last_answer->>'step')::integer=p_step then v_run.last_answer end,
    'xp',case when v_run.result='win' then 300 else 0 end,'gold',case when v_run.result='win' then 50 else 0 end,
    'yo',v_wallet->'yo'
  );
end;
$$;
revoke all on function public.dm_dortnala(uuid,text,uuid,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.dm_dortnala(uuid,text,uuid,integer,integer,jsonb) to service_role;
