create table dm_private.museum_learning_v1(
 student_id uuid not null references public.students(id) on delete cascade,
 kind text not null, item text not null, created_at timestamptz not null default now(),
 primary key(student_id,kind,item));
alter table dm_private.museum_learning_v1 enable row level security;
revoke all on dm_private.museum_learning_v1 from public,anon,authenticated;
create function public.dm_museum_v1(p_token text,p_events jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare st public.students; sid uuid; m jsonb; e jsonb; w text; k text;
begin
 st:=dm_private.rpc_ogrenci(p_token,'');
 if st.id is null or st.status is distinct from 'approved' or st.role is distinct from 'student' or st.frozen_at is not null then raise exception 'Invalid session'; end if;
 sid:=st.id;
 if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)>100 or octet_length(p_events::text)>24000 then raise exception 'Invalid activity';end if;
 if jsonb_array_length(p_events)>0 then
 perform pg_advisory_xact_lock(hashtextextended(sid::text,60230));
 if (select count(*) from dm_private.museum_learning_v1 where student_id=sid)<25000 then
 for e in select jsonb_array_elements(p_events) loop
  k:=e->>0; w:=e->>1;
  if k is null or k not in ('words','miss','listen','speak','again','failed') or coalesce(length(w),0) not between 1 and 100 then continue;end if;
  if k='words' then
    insert into dm_private.museum_learning_v1(student_id,kind,item)
    select sid,case when kind='miss' then 'fixed' else 'memory' end,w from dm_private.museum_learning_v1
    where student_id=sid and item=w and (kind='miss' or (kind='words' and created_at<now()-interval '7 days')) on conflict do nothing;
  elsif k='again' then
    if not exists(select from dm_private.museum_learning_v1 where student_id=sid and kind='retry' and item=w) then continue;end if;
  elsif k='failed' and exists(select from dm_private.museum_learning_v1 where student_id=sid and kind='failed' and item=w) then k:='retry';
  end if;
  insert into dm_private.museum_learning_v1(student_id,kind,item) values(sid,k,w) on conflict do nothing;
 end loop;
 end if;
 end if;
 select coalesce(jsonb_object_agg(kind,n),'{}') into m from (select kind,count(*) n from dm_private.museum_learning_v1 where student_id=sid group by kind) v;
 with results as (
 select id::text id,finished_at t,coalesce(outcome=case when host_id=sid then 'host' else 'guest' end,false) won
 from public.dm_live_duels where (host_id=sid or guest_id=sid) and status='finished'
 union all select id::text,completed_at,coalesce(won,false) from public.dm_virtual_duel_runs where student_id=sid and completed_at is not null
 ), blocks as (select won,count(*) filter(where not won) over(order by t,id) grp from results),
 runs as (select count(*) n from blocks where won group by grp)
 select m||jsonb_build_object('wins',coalesce(sum(n),0),'run',coalesce(max(n),0)) into m from runs;
 with games as (select game_key,count(*) n from public.dm_game_reward_runs where student_id=sid and game_key not in ('ba','live_duel','virtual_duel','virtual_duel_native') group by game_key)
 select m||jsonb_build_object('games',coalesce(jsonb_object_agg(game_key,n),'{}'::jsonb),'plays',coalesce(sum(n),0)) into m from games;
 return m||jsonb_build_object(
 'league',(select count(*) from public.dm_weekly_results where student_id=sid and rank_no=1 and xp>0),
 'team',(select count(*) from dm_private.team_champion_cycles where team_id is not null and cycle_end<=now() and sid=any(member_ids)),
 'dialogues',(select count(*) from public.dm_papi_dialogue_runs where student_id=sid and result->>'passed'='true'),
 'diction',(select coalesce(sum(correct_count),0) from public.game_scores where student_id=sid and game_key='dikte'),
 'perfect',(select count(*) from public.game_scores where student_id=sid and correct_count>0 and wrong_count=0),
 'returning',(select count(*) from (select created_at-lag(created_at) over(order by created_at) gap from public.dm_game_reward_runs where student_id=sid) g where gap>=interval '7 days'),
 'variety',(select coalesce(max(n),0) from (select count(distinct game_key) n from public.dm_game_reward_runs where student_id=sid group by (created_at at time zone 'Europe/Istanbul')::date) v)
 );
end $$;
revoke all on function public.dm_museum_v1(text,jsonb) from public;
grant execute on function public.dm_museum_v1(text,jsonb) to anon,authenticated;
