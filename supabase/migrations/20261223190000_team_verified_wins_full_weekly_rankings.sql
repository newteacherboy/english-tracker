CREATE OR REPLACE FUNCTION dm_private.team_live_eligible(d dm_live_duels, actor uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare side text; reward jsonb; correct integer; answered integer;
begin
 if d.status is distinct from 'finished' or actor is null then return false; end if;
 side:=case when d.host_id=actor then 'host' when d.guest_id=actor then 'guest' else null end;
 if side is null or d.forfeit_side is not distinct from side then return false;end if;
 reward:=case when side='host' then d.host_reward else d.guest_reward end;
 correct:=coalesce((reward->>'correct')::int,0);
 if d.outcome=side and correct>0 then return true;end if;
 if d.mode='race' then return d.outcome=side and (coalesce((reward->>'finished')::boolean,false) or correct>=6);
 elsif d.mode in ('snow','fish','gallop') then return correct>=6 or (d.outcome=side and d.forfeit_side is null and correct>0);
 elsif d.mode='kafa' then return d.outcome=side and coalesce((reward->>'goals')::int,0)>0;
 else return correct>=6;end if;
end $function$
;
CREATE OR REPLACE FUNCTION dm_private.team_word_race_finished()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare total integer; host_correct integer; guest_correct integer;
begin
 if old.state is distinct from 'finished' and new.state='finished' then
  select count(*) into total from jsonb_array_elements(new.course) e where e->>'k'='word' and (e->>'right')::boolean;
  host_correct:=coalesce((new.host_score->>'correct')::integer,0);
  guest_correct:=coalesce((new.guest_score->>'correct')::integer,0);
  if total>0 and host_correct>0 and (new.winner='host' or host_correct*100>=total*60) then
   perform dm_private.team_score(new.host_id,'duel','word-race',new.id);
  end if;
  if total>0 and new.guest_id is not null and guest_correct>0 and (new.winner='guest' or guest_correct*100>=total*60) then
   perform dm_private.team_score(new.guest_id,'duel','word-race',new.id);
  end if;
 end if;
 return new;
end
$function$
;
CREATE OR REPLACE FUNCTION public.dm_team_cycle_ranking(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  s public.students;
  info jsonb := dm_private.team_cycle_info(now());
  c_no int := (info->>'cycleNo')::int;
  c_start timestamptz := (info->>'cycleStart')::timestamptz;
  c_end timestamptz := (info->>'cycleEnd')::timestamptz;
  rows jsonb; weekly jsonb;
begin
  s := dm_private.duel_session(p_token);
  if s.id is null then
    return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.');
  end if;
  if not public.dm_social_allowed(s.id, 'social') then
    return jsonb_build_object('ok', false, 'message', 'Takım özellikleri sosyal ayarlarında kapalı.');
  end if;

  select jsonb_agg(to_jsonb(x)) into rows
  from (
    select
      t.id,
      t.name,
      t.crest,
      coalesce(sum(sc.points), 0)::int as points
    from dm_private.teams t
    left join dm_private.team_scores sc
      on sc.team_id = t.id
     and (c_no = 0 or sc.created_at >= c_start)
     and sc.created_at < c_end
    where t.deleted_at is null
    group by t.id, t.name, t.crest
    order by coalesce(sum(sc.points), 0) desc, t.id asc

  ) x;

  select jsonb_agg(to_jsonb(x) order by x.points desc,x.id) into weekly from (
    select t.id,t.name,t.crest,coalesce(sum(sc.points),0)::int points
    from dm_private.teams t left join dm_private.team_scores sc on sc.team_id=t.id
    and sc.week=dm_private.team_week(dm_private.team_today())
    where t.deleted_at is null group by t.id,t.name,t.crest
  ) x;
  return jsonb_build_object(
    'ok', true,'weeklyRows',coalesce(weekly,'[]'::jsonb),
    'cycleNo', c_no,
    'cycleStart', c_start,
    'cycleEnd', c_end,
    'rows', coalesce(rows, '[]'::jsonb)
  );
end;
$function$
;

-- Reconcile only completed, eligible team rounds from this week. No duplicate notifications.
select dm_private.team_score_at(r.student_id,r.kind,r.game,r.run_id,d.finished_at,false)
from dm_private.team_runs r join public.dm_live_duels d on d.id=r.run_id
where r.game='duel' and r.kind='duel' and dm_private.team_live_eligible(d,r.student_id)
 and d.finished_at >= (dm_private.team_week(dm_private.team_today())::timestamp at time zone 'Europe/Istanbul')
 and not exists(select 1 from dm_private.team_scores s where (s.student_id,s.kind,s.game,s.run_id)=(r.student_id,r.kind,r.game,r.run_id));