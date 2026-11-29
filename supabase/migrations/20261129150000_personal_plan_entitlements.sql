begin;

CREATE OR REPLACE FUNCTION public.dm_plan_limits(plan text)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case plan
    when 'premium_pro' then '{"plan":"premium_pro","energyMax":60,"unlimitedEnergy":true,"dailyGold":75,"monthlyShields":5,"mola":5,"pwmDaily":null,"pwmUnlimited":true,"ads":false,"leagueDailyCap":7000}'::jsonb
    when 'pro' then '{"plan":"pro","energyMax":40,"unlimitedEnergy":false,"dailyGold":30,"monthlyShields":2,"mola":3,"pwmDaily":5,"pwmUnlimited":false,"ads":false,"leagueDailyCap":3500}'::jsonb
    else '{"plan":"free","energyMax":25,"unlimitedEnergy":false,"dailyGold":0,"monthlyShields":0,"mola":1,"pwmDaily":null,"pwmUnlimited":false,"ads":true,"leagueDailyCap":3500}'::jsonb end
$function$;

create or replace function public.dm_goal3d_access(actor uuid) returns jsonb
language plpgsql stable set search_path='' as $$
declare p text:=public.dm_plan(actor,'student'); d date:=(now() at time zone 'Europe/Istanbul')::date;
 used int; old_used int; bonus int;
begin
 select coalesce((select x.used from public.dm_goal3d_progress x where x.student_id=actor and x.reward_day=d),0) into used;
 select count(*) into old_used from public.dm_goal_runs where student_id=actor and started_at>=d::timestamp at time zone 'Europe/Istanbul';
 select count(*) into bonus from dm_ad_rewards.premium_offers where student_id=actor and game='word-goal' and reward_day=d and redeemed_at is not null;
 return jsonb_build_object('ok',true,'plan',p,'premium',p='premium_pro','limit',case when p='premium_pro' then 999 else (case when p='pro' then 5 else 2 end)+bonus end,'remaining',case when p='premium_pro' then 999 else greatest(0,(case when p='pro' then 5 else 2 end)+bonus-used-old_used) end,'period','day');
end $$;

create or replace function public.dm_surf_play(p_actor uuid,p_op text,p_run uuid default null,p_question uuid default null,p_pick integer default null)
returns jsonb language plpgsql set search_path='' as $$
declare st public.students; s public.dm_surf_progress; today date:=(now() at time zone 'Europe/Istanbul')::date;
 day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD'); plan text; premium boolean; ads integer; remaining integer; grade integer;
 q jsonb; good boolean; v jsonb; ver bigint; result jsonb:='{}'; last_xp int:=0;
begin
 if p_op not in ('status','start','answer','finish') then raise exception 'Geçersiz işlem.';end if;
 select * into st from public.students where id=p_actor and status='approved' and role='student' and frozen_at is null for update;
 if not found or coalesce(st.profile->>'teacher_portal_guest','false')='true' or st.username='dijimedu_demo' then raise exception 'Kişisel öğrenci oturumu gerekli.';end if;
 insert into public.dm_surf_progress(student_id) values(p_actor) on conflict do nothing;
 select * into s from public.dm_surf_progress where student_id=p_actor for update;
 if s.reward_day<>today then s.reward_day:=today;s.used:=0;end if;
 plan:=public.dm_plan(p_actor,'student'); premium:=plan='premium_pro';
 select count(*)::int into ads from dm_ad_rewards.premium_offers where student_id=p_actor and game='dalga-sorfu' and reward_day=today and redeemed_at is not null;
 remaining:=case when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 grade:=case when coalesce(st.selected_class,st.class_no) between 1 and 8 then coalesce(st.selected_class,st.class_no) else 5 end;
 if p_op='start' then
  if p_run is null then raise exception 'Geçersiz oyun oturumu.';end if;
  if s.run_id is distinct from p_run then
   if remaining<=0 then return jsonb_build_object('ok',false,'message','Bugünkü oyun hakkın doldu.','premium',premium,'remaining',remaining,'used',s.used,'adGrants',ads,'plan',plan);end if;
   if s.run_started_at is not null and s.run_started_at>clock_timestamp()-interval '1 second' then return jsonb_build_object('ok',false,'message','Yeni oyuna başlamak için bir saniye bekle.');end if;
   s.question_queue:='[]'::jsonb;s.used:=s.used+1;s.run_id:=p_run;s.run_started_at:=clock_timestamp();s.run_xp:=0;s.words:=0;
   s.question:=public.dm_surf_question(grade,0,s.seen);s.issued_at:=clock_timestamp();s.seen:=array_append(s.seen,lower(s.question->>'en'));s.last_question:=null;s.last_reply:=null;
  end if;
 elsif p_op='answer' then
  if p_run is null or p_question is null or p_run is distinct from s.run_id then return jsonb_build_object('ok',false,'message','Oyun oturumu değişti.');end if;
  if p_question=s.last_question and s.last_reply is not null then return s.last_reply||jsonb_build_object('duplicate',true);end if;
  if s.question is null or p_question::text<>s.question->>'id' or p_pick is null or p_pick<0 or p_pick>=jsonb_array_length(s.question->'options') then return jsonb_build_object('ok',false,'message','Soru güncellendi.');end if;
  if s.run_started_at < clock_timestamp()-interval '2 hours' then return jsonb_build_object('ok',false,'message','Oturum süresi doldu.');end if;
  if s.run_started_at>clock_timestamp()-make_interval(secs => s.words+1) then return jsonb_build_object('ok',false,'message','Cevap henüz kaydedilemiyor.');end if;
  q:=s.question; good:=(q->'options'->>p_pick)=q->>'tr';s.last_question:=p_question;
  result:=jsonb_build_object('correct',good,'answer',q->>'tr','word',q->>'en');
  if good then
   insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
   values(p_actor,'surf:'||s.run_id::text||':'||day,'dalga-sorfu',grade,'{}',5,0)
   on conflict(student_id,run_id) do update set xp=public.dm_game_reward_runs.xp+5;
   insert into public.extra_data(student_id,key_name,value) values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(st.gold,0))) on conflict(student_id,key_name) do nothing;
   select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
   ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1);
   v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+5,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
   v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
   v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+5));
   v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
   v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+5));
   update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
   s.run_xp:=s.run_xp+5;s.words:=s.words+1;last_xp:=5;
   s.question:=coalesce(s.question_queue->0,public.dm_surf_question(grade,s.words,s.seen));s.question_queue:=s.question_queue-0;s.issued_at:=clock_timestamp();s.seen:=array_append(s.seen,lower(s.question->>'en'));
  else s.question:=null;s.question_queue:='[]'::jsonb;end if;
 elsif p_op='finish' then
  if p_run is not distinct from s.run_id then s.question:=null;s.question_queue:='[]'::jsonb;end if;
 end if;
 if s.question is not null then
  while jsonb_array_length(s.question_queue)<5 loop
   q:=public.dm_surf_question(grade,s.words+jsonb_array_length(s.question_queue)+1,s.seen);
   s.question_queue:=s.question_queue||jsonb_build_array(q);
   s.seen:=array_append(s.seen,lower(q->>'en'));
  end loop;
 end if;
 if cardinality(s.seen)>120 then s.seen:=s.seen[cardinality(s.seen)-119:cardinality(s.seen)];end if;
 remaining:=case when premium then 999 else greatest(0,(case when plan='pro' then 5 else 2 end)+ads-s.used) end;
 result:=result||jsonb_build_object('ok',true,'premium',premium,'plan',plan,'remaining',remaining,'used',s.used,'adGrants',ads,'runId',s.run_id,'question',public.dm_surf_client_question(s.question),'questions',(select coalesce(jsonb_agg(public.dm_surf_client_question(value)),'[]'::jsonb) from jsonb_array_elements(s.question_queue)),'words',s.words,'runXp',s.run_xp,'xp',last_xp);
 if p_op='answer' then
   if v is null then select value into v from public.extra_data where student_id=p_actor and key_name='yo';end if;
   result:=result||jsonb_build_object('yo',v);s.last_reply:=result;
 end if;
 update public.dm_surf_progress set reward_day=s.reward_day,used=s.used,run_id=s.run_id,run_started_at=s.run_started_at,run_xp=s.run_xp,words=s.words,question=s.question,question_queue=s.question_queue,issued_at=s.issued_at,seen=s.seen,last_question=s.last_question,last_reply=s.last_reply,updated_at=now() where student_id=p_actor;
 return result;
end $$;

CREATE OR REPLACE FUNCTION dm_private.duel_rights(actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare plan text; t0 timestamptz:=dm_private.duel_day_start(); today date:=(now() at time zone 'Europe/Istanbul')::date;
 live_used int; papi_used int; live_bonus int; papi_bonus int; unlimited boolean;
begin
 plan:=public.dm_plan(actor,'student');
 unlimited:=plan='premium_pro';
 select count(*) into live_used from public.dm_live_duels d where d.kind='live' and (
   (d.host_id=actor and d.created_at>=t0 and (d.status in ('matched','finished')
     or (d.status='searching' and (d.created_at>now()-interval '30 seconds' or d.hold_until>now()))))
   or (d.guest_id=actor and d.matched_at>=t0));
 select count(*) into papi_used from public.dm_live_duels d where d.kind='papi' and d.host_id=actor and d.created_at>=t0 and d.status<>'cancelled';
 select count(*) filter(where game='duel-live'),count(*) filter(where game='duel-papi') into live_bonus,papi_bonus
  from dm_ad_rewards.premium_offers where student_id=actor and reward_day=today and redeemed_at is not null and game in ('duel-live','duel-papi');
 return jsonb_build_object('plan',plan,'unlimited',unlimited,
  'live',jsonb_build_object('used',live_used,'limit',(case when plan='pro' then 3 else 1 end)+live_bonus,'remaining',case when unlimited then 99 else greatest(0,(case when plan='pro' then 3 else 1 end)+live_bonus-live_used) end),
  'papi',jsonb_build_object('used',papi_used,'limit',(case when plan='pro' then 5 else 2 end)+papi_bonus,'remaining',case when unlimited then 99 else greatest(0,(case when plan='pro' then 5 else 2 end)+papi_bonus-papi_used) end),
  'social',public.dm_social_allowed(actor,'duels'));
end $function$;

create or replace function dm_private.team_capacity(p_team uuid)
returns integer language sql stable set search_path='' as $$
 select case public.dm_plan(t.captain,'student')
   when 'premium_pro' then null
   when 'pro' then 6
   else 3 end
 from dm_private.teams t where t.id=p_team;
$$;
revoke all on function dm_private.team_capacity(uuid) from public,anon,authenticated;

CREATE OR REPLACE FUNCTION dm_private.team_snapshot(actor uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 with calendar as (select dm_private.team_today() as today),
 my_team as (select t.* from dm_private.team_members m join dm_private.teams t on t.id=m.team_id where m.student_id=actor and t.deleted_at is null),
 scores as (select s.* from dm_private.team_scores s join my_team t on t.id=s.team_id cross join calendar c where s.week=dm_private.team_week(c.today)),
 totals as (select student_id,sum(points) points from scores group by student_id)
 select jsonb_build_object(
 'ok',true,'me',actor,'capacity',(select dm_private.team_capacity(id) from my_team),'team',(select jsonb_build_object('id',id,'name',name,'crest',crest,'captain',captain) from my_team),
 'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.student_id,'name',u.username,'points',coalesce(p.points,0)) order by m.joined_at)
 from dm_private.team_members m join my_team t on t.id=m.team_id join public.students u on u.id=m.student_id left join totals p on p.student_id=m.student_id),'[]'),
 'points',(select coalesce(sum(points),0) from scores),
 'latest',(select jsonb_build_object('name',u.username) from scores sc join public.students u on u.id=sc.student_id
  where not public.dm_blocked(actor,sc.student_id) order by sc.created_at desc limit 1),
 'tasks',(select jsonb_build_object('premium',count(*) filter(where kind='premium'),'duel',count(*) filter(where kind='duel'),'people',count(distinct student_id)) from scores,calendar where scores.day=calendar.today),
 'requests',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'kind',q.kind,'name',t.name,'crest',t.crest,'person',u.username,'incoming',q.student_id=actor,'expiresAt',case when q.kind in ('join','invite') then q.created_at+interval '24 hours' end) order by q.created_at desc)
 from dm_private.team_requests q join dm_private.teams t on t.id=q.team_id join public.students u on u.id=q.student_id where t.deleted_at is null
 and (q.kind='transfer' or q.created_at>now()-interval '24 hours')
 and ((q.student_id=actor and q.kind in ('invite','transfer')) or (t.captain=actor and q.kind='join'))),'[]'),
 'outgoing',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'kind',q.kind,'person',u.username))
 from dm_private.team_requests q join my_team t on t.id=q.team_id join public.students u on u.id=q.student_id
 where t.captain=actor and q.kind in ('invite','transfer') and (q.kind='transfer' or q.created_at>now()-interval '24 hours')),'[]'),
 'eligible',(select team_id=(select id from my_team) from dm_private.team_week_members where student_id=actor and week=dm_private.team_week(dm_private.team_today()))
 )
$function$;

CREATE OR REPLACE FUNCTION public.dm_team_manage(p_token text, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; target public.students; t dm_private.teams; q dm_private.team_requests;
 my_id uuid; target_id uuid; team_id_param uuid; n text; emblem int; rows jsonb; ticket uuid;
 w date:=dm_private.team_week(dm_private.team_today()); activity text:=p_data->>'kind';
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.');end if;
 if not public.dm_social_allowed(s.id,'social') and p_action not in ('leave','delete') then
  return jsonb_build_object('ok',false,'message','Takım özellikleri sosyal ayarlarında kapalı.');end if;
 if p_action='state' then return dm_private.team_snapshot(s.id);end if;

 if p_action in ('search','ranking') then
  if p_action='search' then
   select jsonb_agg(to_jsonb(x)) into rows from
   (select tm.id,tm.name,tm.crest,exists(select 1 from dm_private.team_requests r where r.team_id=tm.id and r.student_id=s.id and r.kind='join' and r.created_at>now()-interval '24 hours') as requested from dm_private.teams tm where tm.deleted_at is null
    and strpos(lower(name),lower(left(trim(coalesce(p_data->>'name','')),30)))>0 order by name limit 30) x;
  else
   select jsonb_agg(to_jsonb(x)) into rows from
   (select ranked_team.id,ranked_team.name,ranked_team.crest,sum(sc.points) points
    from dm_private.teams ranked_team join dm_private.team_scores sc on sc.team_id=ranked_team.id
    where (p_data->>'period'='all' and sc.week<=w) or sc.week=w
    group by ranked_team.id having p_data->>'period'='all' or sum(sc.points)>=150
    order by sum(sc.points) desc,ranked_team.id limit 50) x;
  end if;
  return jsonb_build_object('ok',true,'rows',coalesce(rows,'[]'));
 end if;

 -- Serialize roster mutations, including two captains accepting a request at once.
 perform pg_advisory_xact_lock(19732026);
 delete from dm_private.team_requests where kind in ('join','invite') and created_at<=now()-interval '24 hours';
 select m.team_id into my_id from dm_private.team_members m where m.student_id=s.id;
 if p_action in ('create','edit') then
  n:=trim(p_data->>'name');
  emblem:=(p_data->>'crest')::int;
  if n is null or char_length(n) not between 3 and 30 or n ~ '[[:cntrl:]]' or emblem is null or emblem not between 1 and 20 then
   return jsonb_build_object('ok',false,'message','3–30 karakterlik takım adı ve bir arma seç.');
  end if;
  if p_action='create' and my_id is null then
   insert into dm_private.teams(name,crest,captain) values(n,emblem,s.id) returning id into my_id;
   insert into dm_private.team_members(student_id,team_id) values(s.id,my_id);
  elsif p_action='edit' then
   update dm_private.teams set name=n,crest=emblem where id=my_id and captain=s.id;
   if not found then return jsonb_build_object('ok',false,'message','Kaptan yetkisi gerekli.');end if;
  else return jsonb_build_object('ok',false,'message','Zaten bir takımdasın.');
  end if;
 elsif p_action='ticket' then
  if my_id is null or activity is null or activity not in ('duel','premium') then return jsonb_build_object('ok',false,'message','Önce bir takıma katıl.');end if;
  if exists(select 1 from dm_private.team_week_members where student_id=s.id and week=w and team_id<>my_id) then
   return jsonb_build_object('ok',false,'message','Yeni takımın için pazartesi puan toplamaya başlayabilirsin.');
  end if;
  delete from dm_private.team_tickets where student_id=s.id and expires_at<now();
  insert into dm_private.team_tickets(student_id,team_id,kind) values(s.id,my_id,activity) returning id into ticket;
  return jsonb_build_object('ok',true,'ticket',ticket);
 elsif p_action='join' then
  team_id_param:=(p_data->>'id')::uuid;
  if my_id is not null or not exists(select 1 from dm_private.teams where id=team_id_param and deleted_at is null)
   or coalesce((select count(*) from dm_private.team_members where team_id=team_id_param)>=dm_private.team_capacity(team_id_param),false) then
   return jsonb_build_object('ok',false,'message','Bu takıma şu anda katılınamıyor.');
  end if;
  insert into dm_private.team_requests(team_id,student_id,kind) values(team_id_param,s.id,'join') on conflict do nothing returning id into ticket;
  if ticket is not null then
   select * into t from dm_private.teams where id=team_id_param;
   if public.dm_blocked(s.id,t.captain) or not public.dm_social_allowed(t.captain,'social') then
    delete from dm_private.team_requests where id=ticket;
    return jsonb_build_object('ok',false,'message','Bu takıma şu anda katılınamıyor.');end if;
   perform dm_private.center_event(t.captain,'team-request:'||ticket,'gorev','Takıma katılma isteği',s.username||' takımına katılmak istiyor.',jsonb_build_object('routeTab','team-requests'),s.id);
  end if;
 elsif p_action in ('accept','reject') then
  select * into q from dm_private.team_requests where id=(p_data->>'id')::uuid;
  select * into t from dm_private.teams where id=q.team_id and deleted_at is null;
  if t.id is null or not coalesce(case when q.kind='join' then t.captain=s.id else q.student_id=s.id end,false) then
   return jsonb_build_object('ok',false,'message','İstek bulunamadı.');
  end if;
  if p_action='accept' then
   if not public.dm_social_allowed(q.student_id,'social') or not public.dm_social_allowed(t.captain,'social') or public.dm_blocked(q.student_id,t.captain) then
    return jsonb_build_object('ok',false,'message','Bu takım işlemi sosyal ayarlar nedeniyle kapalı.');end if;
   if q.kind='transfer' then
    update dm_private.teams set captain=s.id where id=t.id and my_id=t.id;
    if not found then return jsonb_build_object('ok',false,'message','Kaptanlık devri artık geçerli değil.');end if;
    delete from dm_private.team_requests where team_id=t.id and kind='transfer';
   else
    if exists(select 1 from dm_private.team_members where student_id=q.student_id)
      or coalesce((select count(*) from dm_private.team_members where team_id=t.id)>=dm_private.team_capacity(t.id),false) then
     return jsonb_build_object('ok',false,'message','Takım dolu veya öğrenci başka bir takımda.');
    end if;
    insert into dm_private.team_members(student_id,team_id) values(q.student_id,t.id);
    delete from dm_private.team_requests where student_id=q.student_id and kind in ('join','invite');
   end if;
  end if;
  delete from dm_private.team_requests where id=q.id;
 elsif p_action='withdraw' then
  delete from dm_private.team_requests r using dm_private.teams tm
  where r.id=(p_data->>'id')::uuid and r.team_id=tm.id and tm.captain=s.id and r.kind in ('invite','transfer');
  if not found then return jsonb_build_object('ok',false,'message','Bekleyen davet bulunamadı.');end if;
 elsif p_action='leave' then
  if exists(select 1 from dm_private.teams where id=my_id and captain=s.id) then
   return jsonb_build_object('ok',false,'message','Önce kaptanlığı devret veya takımı sil.');
  end if;
  delete from dm_private.team_requests where team_id=my_id and student_id=s.id;
  delete from dm_private.team_members where student_id=s.id;
 elsif p_action in ('invite','remove','transfer','delete') then
  select * into t from dm_private.teams where id=my_id and captain=s.id and deleted_at is null;
  if t.id is null then return jsonb_build_object('ok',false,'message','Kaptan yetkisi gerekli.');end if;
  if p_action='delete' then
   update dm_private.teams set deleted_at=now() where id=t.id;
   delete from dm_private.team_requests where team_id=t.id;
   delete from dm_private.team_members where team_id=t.id;
  else
   if p_action='invite' then
    select * into target from public.students where dm_private.tr_ad(username)=dm_private.tr_ad(trim(left(p_data->>'name',80))) limit 1;
    target_id:=target.id;
    if target_id is null or target.status<>'approved' or target_id=s.id or not public.dm_social_allowed(target_id,'social') or public.dm_blocked(s.id,target_id) or exists(select 1 from dm_private.team_members where student_id=target_id)
      or coalesce((select count(*) from dm_private.team_members where team_id=t.id)>=dm_private.team_capacity(t.id),false) then
     return jsonb_build_object('ok',false,'message','Bu üyeye davet gönderilemiyor.');
    end if;
   else
    target_id:=(p_data->>'id')::uuid;
    if target_id=s.id or not exists(select 1 from dm_private.team_members where team_id=t.id and student_id=target_id) then
     return jsonb_build_object('ok',false,'message','Üye bulunamadı.');
    end if;
   end if;
   if p_action='remove' then
    delete from dm_private.team_requests where team_id=t.id and student_id=target_id;
    delete from dm_private.team_members where team_id=t.id and student_id=target_id;
   else
    if p_action='transfer' then delete from dm_private.team_requests where team_id=t.id and kind='transfer';end if;
    insert into dm_private.team_requests(team_id,student_id,kind) values(t.id,target_id,p_action) on conflict do nothing returning id into ticket;
    if ticket is not null then
     perform dm_private.center_event(target_id,'team-request:'||ticket,'gorev',
      case when p_action='invite' then 'Takım daveti' else 'Kaptanlık teklifi' end,
      t.name||case when p_action='invite' then ' seni takıma davet etti.' else ' kaptanlığı sana devretmek istiyor.' end,
      jsonb_build_object('routeTab','team-requests'),s.id);
    end if;
   end if;
  end if;
 else
  return jsonb_build_object('ok',false,'message','Geçersiz takım işlemi.');
 end if;
 return dm_private.team_snapshot(s.id);
exception
 when unique_violation then return jsonb_build_object('ok',false,'message','Bu takım adı kullanılıyor.');
 when invalid_text_representation or numeric_value_out_of_range then return jsonb_build_object('ok',false,'message','Geçersiz takım bilgisi.');
end $function$;

CREATE OR REPLACE FUNCTION public.dm_progress_league(
  week date DEFAULT (date_trunc('week'::text, (now() AT TIME ZONE 'Europe/Istanbul'::text)))::date
)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with bounds as (
    select
      week::timestamp at time zone 'Europe/Istanbul' as a,
      (week + 7)::timestamp at time zone 'Europe/Istanbul' as b
  ),
  eligible as materialized (
    select
      s.id,
      s.username,
      s.class_no,
      public.dm_student_level(coalesce((e.value->>'totalXp')::numeric, 0)) as level
    from public.students s
    left join public.extra_data e
      on e.student_id = s.id and e.key_name = 'yo'
    where s.status = 'approved'
      and s.role = 'student'
      and s.id <> 'dcde2026-1015-4000-8000-000000000001'::uuid
  ),
  qualified as materialized (
    select * from eligible where level >= 5
  ),
  run_ev as (
    select
      r.student_id,
      (r.created_at at time zone 'Europe/Istanbul')::date as d,
      r.xp::numeric as p
    from public.dm_game_reward_runs r
    cross join bounds
    join qualified q on q.id = r.student_id
    where week >= date '2026-11-23'
      and r.xp > 0
      and r.created_at >= bounds.a
      and r.created_at < bounds.b
  ),
  lp_ev as (
    select
      p.student_id,
      (p.first_at at time zone 'Europe/Istanbul')::date as d,
      80::numeric as p
    from (
      select
        lp.student_id,
        min(lp.completed_at) as first_at
      from public.lesson_progress lp
      join qualified q on q.id = lp.student_id
      where week >= date '2026-11-23'
        and lp.test_success
      group by lp.student_id, lp.level, lp.category, lp.topic_name
    ) p
    cross join bounds
    where p.first_at >= bounds.a
      and p.first_at < bounds.b
  ),
  daily_xp as (
    select student_id, d, sum(p) as day_points
    from (
      select * from run_ev
      union all
      select * from lp_ev
    ) u
    group by student_id, d
  ),
  weekly_xp as (
    select student_id, coalesce(sum(least(public.dm_plan_limit(student_id,'leagueDailyCap'), day_points)), 0::numeric) as xp
    from daily_xp
    group by student_id
  ),
  base as materialized (
    select
      q.id,
      q.username,
      q.class_no,
      q.level,
      case
        when week < date '2026-11-23' then public.dm_competitive_xp(q.id, week)
        else coalesce(wx.xp, 0::numeric)
      end as xp
    from qualified q
    left join weekly_xp wx on wx.student_id = q.id
  ),
  active_ent as materialized (
    select account_id, account_role, product_key
    from public.dm_entitlements
    where state = 'active'
      and (valid_until is null or valid_until > now())
  ),
  guest_info as materialized (
    select
      g.student_id,
      a.teacher_id,
      (t.is_admin and t.username = 'teacher') as is_admin_teacher
    from public.teacher_portal_guests g
    join public.teacher_portal_access a
      on a.id = g.access_id and a.state = 'approved'
    join public.teachers t
      on t.id = a.teacher_id and t.active and t.frozen_at is null
    where g.alias = 'Premium Oyun'
      and g.preview
  ),
  student_plan as (
    select
      b.id,
      case
        when gi.is_admin_teacher then 'premium_pro'
        when gi.teacher_id is not null then
          case
            when exists (
              select 1 from active_ent ae
              where ae.account_id = gi.teacher_id
                and ae.account_role = 'teacher'
                and ae.product_key = 'teacher_premium_pro'
            ) then 'premium_pro'
            when exists (
              select 1 from active_ent ae
              where ae.account_id = gi.teacher_id
                and ae.account_role = 'teacher'
                and ae.product_key = 'teacher_pro'
            ) then 'pro'
            else 'free'
          end
        when exists (
          select 1 from active_ent ae
          where ae.account_id = b.id
            and ae.account_role = 'student'
            and ae.product_key = any (array[
              'diji_premium_pro','premium','premium_plus','premium_max',
              'diji_premium','diji_premium_plus','diji_premium_max'
            ])
        ) then 'premium_pro'
        when exists (
          select 1 from active_ent ae
          where ae.account_id = b.id
            and ae.account_role = 'student'
            and ae.product_key = 'diji_pro'
        ) then 'pro'
        else 'free'
      end as membership_tier
    from base b
    left join guest_info gi on gi.student_id = b.id
  ),
  tier as (
    select
      b.*,
      case
        when b.level >= 15 and b.xp >= 1800 then 'sampiyon'
        when b.level >= 10 and b.xp >= 750 then 'super'
        else 'yerel'
      end as league,
      sp.membership_tier
    from base b
    join student_plan sp on sp.id = b.id
  ),
  ranks as (
    select
      *,
      row_number() over (partition by league order by xp desc, username, id) as rank
    from tier
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id,
    'name', username,
    'class', class_no,
    'level', level,
    'xp', xp,
    'league', league,
    'rank', rank,
    'membership_tier', membership_tier
  ) order by xp desc, username, id), '[]')
  from ranks;
$function$;

create or replace function public.dm_daily_league_notice(p_t text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s public.students; d date:=(now() at time zone 'Europe/Istanbul')::date; a timestamptz; z timestamptz; xp numeric;
begin
 s:=dm_private.rpc_ogrenci(p_t,'');
 if s.id is null then return null; end if;
 a:=d::timestamp at time zone 'Europe/Istanbul'; z:=(d+1)::timestamp at time zone 'Europe/Istanbul';
 select coalesce(sum(p),0) into xp from (
 select r.xp p from public.dm_game_reward_runs r where r.student_id=s.id and r.xp>0 and r.created_at>=a and r.created_at<z
 union all
 select 80 from (select min(completed_at) first_at from public.lesson_progress where student_id=s.id and test_success group by level,category,topic_name) q where q.first_at>=a and q.first_at<z
 ) ev;
 -- During the transitional week both calculations must be capped to avoid a premature notice.
 if d<date '2026-11-23' then xp:=least(xp,dm_private.competitive_xp_legacy(s.id,d)-dm_private.competitive_xp_legacy(s.id,d+1)); end if;
 return jsonb_build_object('day',d,'reached',xp>=public.dm_plan_limit(s.id,'leagueDailyCap'),'cap',public.dm_plan_limit(s.id,'leagueDailyCap'),'account',s.id);
end $$;

do $migration$
declare signature regprocedure; definition text;
begin
 foreach signature in array array[
   'public.dm_competitive_xp(uuid,date)'::regprocedure
 ] loop
  definition:=pg_get_functiondef(signature);
  if position('least(3500,day_points)' in definition)=0 then
   raise exception 'Unexpected competitive XP function: %',signature;
  end if;
  execute replace(definition,'least(3500,day_points)','least(public.dm_plan_limit(actor,''leagueDailyCap''),day_points)');
 end loop;
end $migration$;

create table if not exists dm_private.sapan_plays (
 student_id uuid not null references public.students(id) on delete cascade,
 play_day date not null,
 run_id uuid not null,
 primary key (student_id, play_day, run_id)
);
alter table dm_private.sapan_plays enable row level security;
revoke all on dm_private.sapan_plays from public,anon,authenticated;
grant select,insert on dm_private.sapan_plays to service_role;

create or replace function public.dm_sapan_access(p_actor uuid, p_run uuid default null)
returns jsonb language plpgsql set search_path='' as $$
declare
 today date := (now() at time zone 'Europe/Istanbul')::date;
 student public.students;
 plan text;
 base_limit integer;
 credits integer;
 used integer;
 accepted boolean := true;
begin
 select * into student from public.students where id=p_actor
   and role='student' and status='approved' and frozen_at is null for update;
 if not found or coalesce(student.profile->>'teacher_portal_guest','false')='true' then
   return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabına giriş yap.');
 end if;
 if now() < timestamptz '2026-11-30 17:00:00+03' and
   lower(replace(student.username,'ı','i')) !~ '^irmak($| )' then
   return jsonb_build_object('ok',false,'message','Papi Sapan Fırtınası henüz açılmadı.');
 end if;
 plan := public.dm_plan(p_actor,'student');
 base_limit := case when plan='pro' then 5 else 2 end;
 select count(*) into credits from dm_ad_rewards.premium_offers where student_id=p_actor
   and game='sapan-firtinasi' and reward_day=today and redeemed_at is not null;
 select count(*) into used from dm_private.sapan_plays where student_id=p_actor and play_day=today;
 if p_run is not null and plan<>'premium_pro' and not exists(
   select 1 from dm_private.sapan_plays where student_id=p_actor and play_day=today and run_id=p_run
 ) then
   accepted := used < base_limit + credits;
   if accepted then
     insert into dm_private.sapan_plays values (p_actor,today,p_run);
     used := used + 1;
   end if;
 end if;
 return jsonb_build_object('ok',accepted,'plan',plan,'used',used,'adGrants',credits,
   'remaining',case when plan='premium_pro' then 999 else greatest(0,base_limit+credits-used) end,
   'message',case when not accepted then 'Bugünkü oyun hakkın doldu.' end);
end $$;
revoke all on function public.dm_sapan_access(uuid,uuid) from public,anon,authenticated;
grant execute on function public.dm_sapan_access(uuid,uuid) to service_role;

commit;
