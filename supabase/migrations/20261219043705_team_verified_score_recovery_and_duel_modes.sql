CREATE OR REPLACE FUNCTION dm_private.team_bind(actor uuid, ticket uuid, activity text, game_key text, run_key uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare t dm_private.team_tickets; w date:=dm_private.team_week(dm_private.team_today()); selected_team uuid;
begin
 if ticket is null or run_key is null then return false;end if;
 select * into t from dm_private.team_tickets x where x.id=ticket and x.student_id=actor and x.kind=activity for update;
 if t.id is null then return false;end if;
 if t.used_at is not null then
  return exists(select 1 from dm_private.team_runs r where (r.student_id,r.kind,r.game,r.run_id,r.team_id)=(actor,activity,game_key,run_key,t.team_id));
 end if;
 if t.expires_at<=now() then return false;end if;
 if not exists(select 1 from dm_private.team_members m join dm_private.teams tm on tm.id=m.team_id
  where m.student_id=actor and m.team_id=t.team_id and tm.deleted_at is null) then return false;end if;
 insert into dm_private.team_week_members values(actor,w,t.team_id) on conflict do nothing;
 select team_id into selected_team from dm_private.team_week_members m where m.student_id=actor and m.week=w;
 if selected_team is distinct from t.team_id then return false;end if;
 insert into dm_private.team_runs values(actor,activity,game_key,run_key,t.team_id,now()) on conflict do nothing;
 if not exists(select 1 from dm_private.team_runs r where (r.student_id,r.kind,r.game,r.run_id,r.team_id)=(actor,activity,game_key,run_key,t.team_id)) then return false;end if;
 update dm_private.team_tickets set used_at=now() where id=ticket;
 return true;
end $function$
;
CREATE OR REPLACE FUNCTION dm_private.team_score_at(actor uuid, activity text, game_key text, run_key uuid, event_at timestamptz, notify_members boolean)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r dm_private.team_runs; d date:=(event_at at time zone 'Europe/Istanbul')::date; w date:=dm_private.team_week(d); sender text;
begin
 select * into r from dm_private.team_runs x where (x.student_id,x.kind,x.game,x.run_id)=(actor,activity,game_key,run_key);
 if not found then return 0;end if;
 if exists(select 1 from dm_private.team_scores x where (x.student_id,x.kind,x.game,x.run_id)=(actor,activity,game_key,run_key)) then return 10;end if;
 if event_at is null or event_at>now()+interval '5 seconds' or event_at<r.started_at-interval '5 seconds' or event_at>r.started_at+interval '2 hours' or w<>dm_private.team_week(dm_private.team_today()) or dm_private.team_week((r.started_at at time zone 'Europe/Istanbul')::date)<>w then return 0;end if;
 if not public.dm_social_allowed(actor,'social') then return 0;end if;
 if not exists(select 1 from dm_private.team_members m join dm_private.teams t on t.id=m.team_id
  where m.student_id=actor and m.team_id=r.team_id and m.joined_at<=r.started_at and t.deleted_at is null) then return 0;end if;
 insert into dm_private.team_scores(student_id,kind,game,run_id,team_id,week,day,created_at)
 values(actor,activity,game_key,run_key,r.team_id,w,d,event_at) on conflict do nothing;
 if not found then return 10;end if;
 if notify_members then
 begin
 select username into sender from public.students where id=actor;
 perform dm_private.center_event(m.student_id,'team-score:'||activity||':'||game_key||':'||run_key||':'||actor,
  'gorev','Takımına yeni katkı',sender||' takıma +10 puan kazandırdı.',jsonb_build_object('routeTab','tab-meduakis'),actor)
 from dm_private.team_members m where m.team_id=r.team_id and m.student_id<>actor
 and public.dm_social_allowed(m.student_id,'social') and not public.dm_blocked(actor,m.student_id);
 exception when others then raise warning 'team score notification failed: %',SQLSTATE; end;
 end if;
 return 10;
end $function$
;
create or replace function dm_private.team_score(actor uuid,activity text,game_key text,run_key uuid) returns integer language sql set search_path='' as $$select dm_private.team_score_at(actor,activity,game_key,run_key,now(),true)$$;
create or replace function dm_private.team_live_eligible(d public.dm_live_duels, actor uuid) returns boolean language plpgsql stable set search_path='' as $$
declare side text; reward jsonb; correct integer; answered integer;
begin
 if d.status is distinct from 'finished' or actor is null then return false; end if;
 side:=case when d.host_id=actor then 'host' when d.guest_id=actor then 'guest' else null end;
 if side is null or d.forfeit_side is not distinct from side then return false;end if;
 reward:=case when side='host' then d.host_reward else d.guest_reward end;
 correct:=coalesce((reward->>'correct')::int,0);
 if d.mode='race' then return d.outcome=side and (coalesce((reward->>'finished')::boolean,false) or correct>=6);
 elsif d.mode in ('snow','fish','gallop') then return correct>=6 or (d.outcome=side and d.forfeit_side is null and correct>0);
 elsif d.mode='kafa' then return d.outcome=side and coalesce((reward->>'goals')::int,0)>0;
 else return correct>=6;end if;
end $$;
create or replace function dm_private.team_duel_finished() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='finished' and old.status is distinct from 'finished' then
  if dm_private.team_live_eligible(new,new.host_id) then perform dm_private.team_score(new.host_id,'duel','duel',new.id); end if;
  if new.guest_id is not null and dm_private.team_live_eligible(new,new.guest_id) then perform dm_private.team_score(new.guest_id,'duel','duel',new.id); end if;
 end if;return new;
end $$;
CREATE OR REPLACE FUNCTION public.dm_team_duel_start(p_token text, p_ticket uuid, p_kind text, p_target text, p_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s public.students; result jsonb; run_key uuid; t dm_private.team_tickets; d public.dm_live_duels;
 v_mode text := case when p_mode in ('race','snow','fish','gallop','kafa') then p_mode else 'classic' end;
begin
 s := dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.'); end if;
 select * into t from dm_private.team_tickets x where x.id=p_ticket and x.student_id=s.id and x.kind='duel' for update;
 if t.id is null or t.expires_at<=now() or t.used_at is not null then
  return jsonb_build_object('ok', false, 'message', 'Takımım ekranından yeniden başlat.');
 end if;
 begin
 case p_kind
  when 'live' then result := public.dm_duel_live_search(p_token, v_mode);
  when 'papi' then result := public.dm_duel_papi_start(p_token, v_mode);
  when 'invite' then result := public.dm_duel_live_invite(p_token, p_target, v_mode);
  else return jsonb_build_object('ok', false, 'message', 'Geçersiz düello türü.');
 end case;
 if result->>'id' is not null then
  run_key := (result->>'id')::uuid;
  select * into d from public.dm_live_duels x where x.id=run_key;
  if not ((d.host_id=s.id and d.created_at>=t.issued_at) or (d.guest_id=s.id and d.matched_at>=t.issued_at)) or not dm_private.team_bind(s.id,p_ticket,'duel','duel',run_key) then raise sqlstate 'PT409';end if;
 end if;
 return result;
 exception when sqlstate 'PT409' then return jsonb_build_object('ok',false,'message','Takım kaydı doğrulanamadı. Takımım ekranından yeniden başlat.');end;
end $function$
;
CREATE OR REPLACE FUNCTION public.dm_team_duel_credit(p_token text, p_duel uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.students; points int; enrolled boolean; d public.dm_live_duels;
begin
 s:=dm_private.duel_session(p_token);
 if s.id is null then return jsonb_build_object('ok',false);end if;
 select * into d from public.dm_live_duels x where x.id=p_duel and s.id in(x.host_id,x.guest_id);
 if d.id is not null and dm_private.team_live_eligible(d,s.id) then
  perform dm_private.team_score_at(s.id,'duel','duel',d.id,d.finished_at,false);
 end if;
 select a.points into points from dm_private.team_scores a where a.student_id=s.id and a.kind='duel' and a.run_id=p_duel;
 select exists(select 1 from dm_private.team_runs a where a.student_id=s.id and a.kind='duel' and a.run_id=p_duel) into enrolled;
 return jsonb_build_object('ok',true,'points',coalesce(points,0),'enrolled',enrolled);
end $function$
;
CREATE OR REPLACE FUNCTION public.dm_team_word_race_start(p_token text, p_ticket uuid, p_op text, p_race uuid DEFAULT NULL::uuid, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor public.students; ticket dm_private.team_tickets; result jsonb; race public.dm_word_races;
begin
 actor:=dm_private.duel_session(p_token);
 if actor.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
 if p_op is null or p_op not in ('search','challenge','accept','papi') then
  return jsonb_build_object('ok',false,'message','Geçersiz yarış işlemi.');
 end if;
 select * into ticket from dm_private.team_tickets t where t.id=p_ticket and t.student_id=actor.id and t.kind='duel' for update;
 if ticket.id is null or ticket.expires_at<=now() then
  return jsonb_build_object('ok',false,'message','Takımım ekranından yeniden başlat.');
 end if;
 if ticket.used_at is not null then
  select r.* into race from public.dm_word_races r join dm_private.team_runs t
   on t.run_id=r.id and t.game='word-race' and t.kind='duel' and t.student_id=actor.id and t.team_id=ticket.team_id
   where r.state in ('seeking','running') and
    ((r.host_id=actor.id and r.created_at>=ticket.issued_at)
      or (r.guest_id=actor.id and r.start_at>=ticket.issued_at))
   order by r.created_at desc limit 1;
  if race.id is not null then return dm_private.race_view(race,actor.id); end if;
  return jsonb_build_object('ok',false,'message','Takımım ekranından yeni bir yarış başlat.');
 end if;
 begin
 result:=public.dm_word_race(p_token,p_op,p_race,p_data);
 if result->>'id' is not null and coalesce((result->>'ok')::boolean,false) then
  select * into race from public.dm_word_races r where r.id=(result->>'id')::uuid;
  if not ((race.host_id=actor.id and race.created_at>=ticket.issued_at) or (race.guest_id=actor.id and race.start_at>=ticket.issued_at)) or not dm_private.team_bind(actor.id,p_ticket,'duel','word-race',race.id) then raise sqlstate 'PT409';end if;
 end if;
 return result;
 exception when sqlstate 'PT409' then return jsonb_build_object('ok',false,'message','Takım kaydı doğrulanamadı. Takımım ekranından yeniden başlat.');end;
end
$function$
;
revoke all on function dm_private.team_score_at(uuid,text,text,uuid,timestamptz,boolean) from public,anon,authenticated;
revoke all on function dm_private.team_live_eligible(public.dm_live_duels,uuid) from public,anon,authenticated;
notify pgrst,'reload schema';
CREATE OR REPLACE FUNCTION public.dm_team_arcade_play(p_actor uuid, p_game text, p_run uuid, p_question uuid, p_pick integer, p_ticket uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  outcome jsonb;
  run_started timestamptz;
  ticket_issued timestamptz;
  correct_words integer;
  points integer;
begin
  case p_game
    when 'dalga-sorfu' then
      outcome := public.dm_surf_play(p_actor,case when p_question is null then 'start' else 'answer' end,p_run,p_question,p_pick);
      select s.run_started_at,s.words into run_started,correct_words
      from public.dm_surf_progress s where s.student_id=p_actor and s.run_id=p_run;
    when 'sapan-firtinasi' then
      outcome := public.dm_sapan_solo_play(p_actor,p_run,p_question,p_pick);
      select s.started_at,s.correct_count into run_started,correct_words
      from dm_private.sapan_solo_runs s where s.student_id=p_actor and s.id=p_run;
    else
      return jsonb_build_object('ok',false,'message','Geçersiz takım oyunu.');
  end case;
  if (outcome->>'ok')::boolean is not true then return outcome; end if;

  if p_question is null and p_ticket is not null then
    select t.issued_at into ticket_issued from dm_private.team_tickets t
    where t.id=p_ticket and t.student_id=p_actor and t.kind='premium';
    if run_started is null or ticket_issued is null or run_started<ticket_issued
      or not dm_private.team_bind(p_actor,p_ticket,'premium',p_game,p_run) then
      raise exception 'Takım oyunu doğrulanamadı. Takımım ekranından yeniden başlat.';
    end if;
  elsif p_question is not null and correct_words>=3 then
    points := dm_private.team_score(p_actor,'premium',p_game,p_run);
    if points>0 then return outcome||jsonb_build_object('teamPoints',points); end if;
  end if;
  return outcome;
end $function$
;
grant execute on function dm_private.team_score_at(uuid,text,text,uuid,timestamptz,boolean) to service_role;
grant execute on function dm_private.team_live_eligible(public.dm_live_duels,uuid) to service_role;
