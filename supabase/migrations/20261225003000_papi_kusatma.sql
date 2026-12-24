-- One resumable match per account. No client access to decks, clocks or results.
create table public.dm_kusatma (
 student_id uuid primary key references public.students(id) on delete cascade,
 day_key date not null, plays int not null, stage int not null,
 run uuid not null, started timestamptz not null, revision int not null,
 state jsonb not null, result text
);
alter table public.dm_kusatma enable row level security;
revoke all on public.dm_kusatma from public, anon, authenticated;
grant select,insert,update on public.dm_kusatma to service_role;

create function public.dm_kusatma_play(p_actor uuid,p_op text,p_run uuid default null,
 p_rev int default null,p_state jsonb default null,p_result text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 r public.dm_kusatma; today date; plan text; quota int; used int; stage_no int;
 reply jsonb; v jsonb; version bigint; local_now timestamp:=now() at time zone 'Europe/Istanbul';
 day_key text:=to_char(local_now,'YYYY-MM-DD');
 week_key text:=to_char(local_now,'IYYY')||'-H'||extract(week from local_now)::int;
 week_xp numeric;
begin
 if now()<timestamptz '2027-01-12 00:30:00+03' then
   return jsonb_build_object('ok',false,'message','Lansman 12 Ocak 2027 saat 00.30’da.');
 end if;
 perform 1 from public.students where id=p_actor and status='approved' and role='student'
 and frozen_at is null and username<>'dijimedu_demo'
 and not exists(select 1 from public.teacher_portal_guests g where g.student_id=p_actor) for update;
 if not found then raise exception 'Student required'; end if;
 select * into r from public.dm_kusatma where student_id=p_actor for update;
 today:=local_now::date;
 plan:=public.dm_plan(p_actor,'student');
 quota:=case plan when 'premium_pro' then null when 'pro' then 2 else 1 end;
 used:=case when r.day_key=today then r.plays else 0 end;
 stage_no:=coalesce(r.stage,1);
 if p_op='start' and (r.run is null or (r.result is not null and r.run<>p_run)) then
   if used>=quota then return jsonb_build_object('ok',false,'message','Günlük hakkın doldu. Yarın tekrar gel.'); end if;
   if p_rev is distinct from stage_no or p_run is null or p_state is null then raise exception 'Stage changed'; end if;
   used:=used+1;
   insert into public.dm_kusatma values(p_actor,today,used,stage_no,p_run,clock_timestamp(),0,p_state,null)
   on conflict(student_id) do update set day_key=excluded.day_key,plays=excluded.plays,
    run=excluded.run,started=excluded.started,revision=0,state=excluded.state,result=null returning * into r;
 elsif p_op='save' then
   if r.run is distinct from p_run or r.run is null then raise exception 'Run changed'; end if;
   if r.result is null and r.revision=p_rev then
     if p_result='win' then
       insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
       values(p_actor,'arcade:kusatma:'||r.run::text,'kusatma',r.stage,'{}',300,50);
       insert into public.extra_data(student_id,key_name,value)
        select id,'yo',jsonb_build_object('totalXp',coalesce(xp,0),'altin',coalesce(gold,0))
        from public.students where id=p_actor on conflict(student_id,key_name) do nothing;
       select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
       version:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,
         coalesce((v->>'guncelleme')::bigint,0)+1,coalesce((v->>'dmRewardVersion')::bigint,0)+1);
       v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+300,
          'altin',coalesce((v->>'altin')::numeric,0)+50,'guncelleme',version,'dmRewardVersion',version,'dmProgressProtocol',1);
       v:=jsonb_set(v,'{xpGun}',jsonb_build_object('tarih',day_key,'xp',300+
         case when v#>>'{xpGun,tarih}'=day_key then coalesce((v#>>'{xpGun,xp}')::numeric,0) else 0 end));
       v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
       v:=jsonb_set(v,array['log',day_key],to_jsonb(coalesce((v#>>array['log',day_key])::numeric,0)+300));
       week_xp:=case when v#>>'{lig,hafta}'=week_key then coalesce((v#>>'{lig,xp}')::numeric,0) else 0 end;
       v:=jsonb_set(v,'{lig}',coalesce(v->'lig','{}')||jsonb_build_object('hafta',week_key,'xp',week_xp+300));
       update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
       update public.students set xp=greatest(coalesce(xp,0),(v->>'totalXp')::numeric),gold=(v->>'altin')::numeric where id=p_actor;
       stage_no:=least(10,stage_no+1);
     end if;
     update public.dm_kusatma set state=p_state,revision=revision+1,result=p_result,stage=stage_no
      where student_id=p_actor returning * into r;
   end if;
 end if;
 reply:=jsonb_build_object('ok',true,'stage',stage_no,'quota',quota,'used',used,'plan',plan);
 if r.run is not null and (r.result is null or r.run=p_run) then
   if r.result='win' and v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo'; end if;
   return reply||jsonb_build_object('run',r.run,'state',r.state,'rev',r.revision,'result',r.result,'yo',v,
     'tick',least(1800,greatest(0,floor(extract(epoch from clock_timestamp()-r.started)*20))));
 end if;
 return reply;
end;
$$;
revoke all on function public.dm_kusatma_play(uuid,text,uuid,int,jsonb,text) from public,anon,authenticated;
grant execute on function public.dm_kusatma_play(uuid,text,uuid,int,jsonb,text) to service_role;
