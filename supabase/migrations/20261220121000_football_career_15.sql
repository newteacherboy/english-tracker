alter table dm_private.football_match add column career_at timestamptz;
CREATE OR REPLACE FUNCTION public.dm_football(p_token text, p_op text DEFAULT 'status'::text, p_id uuid DEFAULT NULL::uuid, p_mode text DEFAULT 'bot'::text, p_kit integer DEFAULT 0, p_room text DEFAULT ''::text, p_round integer DEFAULT 0, p_pick integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 opens_at constant timestamptz := '2027-01-01 00:00:00+03';
 s public.students; u dm_private.football_user; m dm_private.football_match; pl public.students;
 today date:=(now() at time zone 'Europe/Istanbul')::date;
 premium boolean; info jsonb; me int; i int; who uuid; available int; tick int; elapsed int; delta int; j int; w int; v jsonb; gid uuid; flag boolean; other int;
begin
 if p_op='clock' then return jsonb_build_object('ok',true,'serverNow',now(),'launchAt',opens_at);end if;
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabınla giriş yap.');end if;
 if now()<opens_at and public.dm_plan(s.id,'student') is distinct from 'premium_pro' then
   return jsonb_build_object('ok',false,'code','early','serverNow',now(),'launchAt',opens_at,'message','Papi Futbol Arenası 1 Ocak 2027 saat 00.00’da herkese açılıyor. Erken erişim Premium Pro üyelerine açık.');
 end if;
 if now()<opens_at and p_op='start' and p_mode is distinct from 'career' then
 return jsonb_build_object('ok',false,'message','Lansmanda yalnızca kariyer maçları açık.');
 end if;
 if p_op in ('start','cancel','fallback') then perform pg_advisory_xact_lock(409721861);end if;
 select * into u from dm_private.football_user where actor=s.id;
 if not found then
 insert into dm_private.football_user(actor) values(s.id) on conflict do nothing;
 select * into u from dm_private.football_user where actor=s.id;
 end if;
 if p_op in ('status','start','fallback') then
 premium:=coalesce(public.dm_plan(s.id,'student')='premium_pro',false);
 info:=jsonb_build_object('ok',true,'serverNow',now(),'launchAt',opens_at,'premium',premium,'left',case when u.played=today then 0 else 1 end,'stage',u.stage,'kit',u.kit);
 end if;
 if p_op='status' then
 select * into m from dm_private.football_match where id=u.current_id and not ended and created>now()-interval '4 minutes' and (started is not null or created>now()-interval '60 seconds');
 return info||jsonb_build_object('resume',m.id,'kind',m.kind);
 end if;
 if p_op='start' then
 if p_mode is null or p_mode not in ('live','host','join','team','career','bot') or p_kit is null or p_kit not between 0 and 7 then raise exception 'Invalid game';end if;
 select * into m from dm_private.football_match where id=u.current_id and not ended and created>now()-interval '4 minutes' for update;
 if found then
 if m.started is not null then return jsonb_build_object('ok',true,'id',m.id,'resume',true);end if;
 update dm_private.football_match set ended=true where id=m.id;
 end if;
 if not premium and u.played=today then raise exception 'Bugünkü maç hakkını kullandın.';end if;
 if not premium and public.dm_pwm_energy(s)<5 then raise exception 'Maç için 5 enerji gerekiyor.';end if;
 if p_mode in ('live','host','join','team') and not public.dm_social_allowed(s.id,'social') then raise exception 'Bu mod için sosyal özellikler açık olmalı.';end if;
 if p_mode='team' and not exists(select 1 from dm_private.team_members where student_id=s.id) then raise exception 'Önce bir takıma katıl.';end if;
 if p_mode in ('live','join') then
 select * into m from dm_private.football_match x where x.a<>s.id and not x.ended and x.started is null and
 ((p_mode='live' and x.kind='live' and x.created>now()-interval '12 seconds') or
 (p_mode='join' and x.kind='host' and x.code=upper(trim(p_room)) and x.created>now()-interval '60 seconds'))
 and not exists(select 1 from public.student_blocks where (blocker_id=s.id and blocked_id=x.a) or (blocker_id=x.a and blocked_id=s.id))
 order by x.created limit 1 for update;
 if not found and p_mode='join' then raise exception 'Oda bulunamadı veya süresi doldu.';end if;
 else m.id:=null;
 end if;
 if m.id is null then
 insert into dm_private.football_match(a,kind,code,grade,kits,level) values(s.id,p_mode,case when p_mode='host' then upper(left(replace(gen_random_uuid()::text,'-',''),8)) end,
 greatest(2,least(10,coalesce(nullif(s.selected_class,0),s.class_no,4))),array[p_kit,(p_kit+1)%8],u.stage) returning * into m;
 else m.b:=s.id;m.kits[2]:=p_kit;
 end if;
 update dm_private.football_user set current_id=m.id,kit=p_kit where actor=s.id;
 delete from dm_private.football_match where id in (select id from dm_private.football_match where created<now()-interval '2 days' limit 20);
 else
 if p_id is null or p_id is distinct from u.current_id then raise exception 'Maç bulunamadı.';end if;
 select * into m from dm_private.football_match where id=p_id and s.id in (a,b) for update;
 if not found then raise exception 'Maç bulunamadı.';end if;
 if p_op='cancel' and m.started is null then update dm_private.football_match set ended=true where id=m.id;return jsonb_build_object('ok',true,'cancelled',true);end if;
 if p_op='fallback' and m.kind='live' and m.started is null and now()>=m.created+interval '10 seconds' then m.kind:='bot';end if;
 end if;
 me:=case when s.id=m.a then 1 else 2 end;other:=3-me;
 if not m.ended and m.started is null and m.created>now()-interval '60 seconds' and (m.b is not null or m.kind not in ('live','host')) then
 foreach who in array array[m.a,m.b] loop
 continue when who is null;
 select * into pl from public.students where id=who and status='approved' and frozen_at is null for update;
 if not found then raise exception 'Oyuncu hazır değil.';end if;
 if coalesce(public.dm_plan(who,'student'),'free')<>'premium_pro' then
 if now()<opens_at then raise exception 'Erken erişim için Premium Pro gerekiyor.';end if;
 if exists(select 1 from dm_private.football_user where actor=who and played=today) then raise exception 'Bugünkü maç hakkını kullandın.';end if;
 available:=public.dm_pwm_energy(pl);
 if available<5 then raise exception 'Maç için 5 enerji gerekiyor.';end if;
 update public.students set energy=available-5,energy_updated_at=case when available>=pl.energy_max then now() else coalesce(pl.energy_updated_at,now())+(available-pl.energy)*interval '15 minutes' end where id=who;
 insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(who,-5,available-5,'Papi Futbol Arenası');
 end if;
 update dm_private.football_user set played=today where actor=who;
 if m.kind='team' then
 insert into dm_private.team_runs(student_id,kind,game,run_id,team_id,started_at) select who,'premium','football',m.id,team_id,now() from dm_private.team_members where student_id=who;
 end if;
 end loop;
 m.started:=clock_timestamp()+interval '2 seconds';
 if m.kind='career' then m.career_at:=clock_timestamp();m.started:=m.career_at;end if;m.question:=dm_private.football_q(m.grade,'');
 if m.question is null then raise exception 'Kelime bulunamadı.';end if;
 update dm_private.football_match set started=m.started,career_at=m.career_at,question=m.question,b=m.b,kind=m.kind,kits=m.kits where id=m.id;
 end if;
 if m.started is null then
 if m.ended or now()>=m.created+interval '60 seconds' then raise exception 'Odanın süresi doldu.';end if;
 return jsonb_build_object('ok',true,'id',m.id,'wait',true,'code',m.code,'ms',extract(epoch from now()-m.created)*1000);
 end if;
 elapsed:=floor(extract(epoch from clock_timestamp()-m.started)*1000);
 delta:=elapsed-round((m.round_no-1)*45000.0/7);
 if m.career_at is not null then
   delta:=floor(extract(epoch from clock_timestamp()-m.career_at)*1000);
   if not m.ended and p_op='pick' and p_round=m.round_no and delta between 0 and 4999 and p_pick between 1 and 4 then
     m.picks[1]:=p_pick;
   end if;
 end if;
 if not m.ended and elapsed>180000 then
 m.ended:=true; update dm_private.football_match set ended=true where id=m.id;
 end if;
 if not m.ended and (delta>=5000 or (m.career_at is not null and m.picks[1]>0)) then
 w:=0;
 for i in 1..2 loop
 if m.career_at is not null and i=2 then flag:=false;
 elsif m.b is null and i=2 then flag:=random()<(case when m.kind='career' then .28+.095*least(4,m.level) else .5 end);
 else flag:=coalesce(m.picks[i]>0 and m.question->'choices'->>(m.picks[i]-1)=m.question->>'tr',false);end if;
 if flag then m.correct[i]:=m.correct[i]+1;w:=case when w=1 then 3 else i end;end if;
 end loop;
 if w in (1,2) then m.goals[w]:=m.goals[w]+1;end if;
 m.last_result:=jsonb_build_object('round',m.round_no,'answer',m.question->>'tr','w',w,'picks',m.picks,'en',m.question->>'en','choices',m.question->'choices');
 if (m.career_at is not null and m.round_no>=15) or
    (m.career_at is null and m.round_no>=7 and (m.goals[1]<>m.goals[2] or m.round_no>=25)) then
 m.ended:=true;m.winner:=case when m.career_at is not null then case when m.correct[1]>=12 then 1 else 2 end when m.goals[1]>m.goals[2] then 1 when m.goals[2]>m.goals[1] then 2 else 0 end;
 who:=case when m.winner=1 then m.a when m.winner=2 then m.b end;
 if who is not null then
 perform 1 from public.students where id=who for update;
 insert into public.extra_data(student_id,key_name,value) select who,'yo',jsonb_build_object('totalXp',coalesce(xp,0),'altin',coalesce(gold,0)) from public.students where id=who on conflict do nothing;
 v:=dm_private.duel_award(who,m.id,'football',300,30);
 if m.kind='career' then update dm_private.football_user set stage=least(5,stage+1) where actor=who;end if;
 if m.kind='team' then m.team_pts:=dm_private.team_score_at(who,'premium','football',m.id,now(),true);end if;
 end if;
 else
 m.round_no:=m.round_no+1;m.picks:=array[0,0];m.question:=dm_private.football_q(m.grade,m.question->>'en');
 end if;
 if m.career_at is not null then m.career_at:=clock_timestamp()+interval '1.1 seconds';end if;
 update dm_private.football_match set career_at=m.career_at,ended=m.ended,winner=m.winner,correct=m.correct,goals=m.goals,round_no=m.round_no,question=m.question,picks=m.picks,last_result=m.last_result,team_pts=m.team_pts where id=m.id;
 delta:=elapsed-round((m.round_no-1)*45000.0/7);
 end if;
 if m.career_at is not null then delta:=case when m.ended then 5000 else floor(extract(epoch from clock_timestamp()-m.career_at)*1000)::int end;end if;
 if m.career_at is null and not m.ended and p_op='pick' and p_round=m.round_no and delta between 0 and 4999 and p_pick between 1 and 4 and m.picks[me]=0 then
 m.picks[me]:=p_pick;update dm_private.football_match set picks=m.picks where id=m.id;
 end if;
 if m.ended and me=m.winner then select value into v from public.extra_data where student_id=s.id and key_name='yo';else v:=null;end if;
 return jsonb_build_object('ok',true,'id',m.id,'side',me,'career15',m.career_at is not null,'kind',m.kind,'kits',m.kits,'elapsed',elapsed,'delta',delta,'round',m.round_no,'q',case when delta>=0 then m.question-'tr' end,'pick',m.picks[me],'ready',case when m.b is null then delta>2100 else m.picks[other]>0 end,'last',m.last_result,'goals',m.goals,'correct',m.correct,'done',m.ended,'winner',m.winner,'yo',v,'team',m.team_pts,'bot',m.b is null);
exception when raise_exception then return jsonb_build_object('ok',false,'message',sqlerrm);
end $function$
;
