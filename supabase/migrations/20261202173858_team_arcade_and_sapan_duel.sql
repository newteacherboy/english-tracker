-- The arcade engines verify answers and keep their existing personal rewards.
create function public.dm_team_arcade_play(
  p_actor uuid, p_game text, p_run uuid, p_question uuid, p_pick integer, p_ticket uuid
) returns jsonb language plpgsql security definer set search_path='' as $$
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
  elsif p_question is not null and correct_words=3
    and (p_game='sapan-firtinasi' or (outcome->>'correct')::boolean is true) then
    points := dm_private.team_score(p_actor,'premium',p_game,p_run);
    if points>0 then return outcome||jsonb_build_object('teamPoints',points); end if;
  end if;
  return outcome;
end $$;

revoke all on function public.dm_team_arcade_play(uuid,text,uuid,uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.dm_team_arcade_play(uuid,text,uuid,uuid,integer,uuid) to service_role;

create function public.dm_team_sapan_duel_start(p_token text,p_ticket uuid,p_op text,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  actor public.students;
  ticket dm_private.team_tickets;
  outcome jsonb;
  match dm_private.sapan_matches;
begin
  actor := dm_private.duel_session(p_token);
  if actor.id is null then return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.'); end if;
  if p_op is null or p_op not in ('search','accept') then return jsonb_build_object('ok',false,'message','Geçersiz düello işlemi.'); end if;
  select * into ticket from dm_private.team_tickets t
  where t.id=p_ticket and t.student_id=actor.id and t.kind='duel'
    and t.expires_at>now() and t.used_at is null;
  if ticket.id is null then return jsonb_build_object('ok',false,'message','Takımım ekranından yeniden başlat.'); end if;

  begin
    outcome := public.dm_sapan_duel(p_token,p_op,p_id,'{}');
    select * into match from dm_private.sapan_matches m where m.id=(outcome#>>'{match,id}')::uuid;
    if ((p_op='search' and match.host_id=actor.id and match.created_at>=ticket.issued_at)
      or (p_op='accept' and match.guest_id=actor.id and match.started_at>=ticket.issued_at))
      and not dm_private.team_bind(actor.id,p_ticket,'duel','sapan-duel',match.id) then
      raise sqlstate 'PT409';
    end if;
  exception when sqlstate 'PT409' then
    return jsonb_build_object('ok',false,'message','Takım oyunu doğrulanamadı. Takımım ekranından yeniden başlat.');
  end;
  return outcome;
end $$;

revoke all on function public.dm_team_sapan_duel_start(text,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_team_sapan_duel_start(text,uuid,text,uuid) to anon,authenticated;

create function dm_private.team_sapan_finished() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.host_score>new.guest_score then
    perform dm_private.team_score(new.host_id,'duel','sapan-duel',new.id);
  elsif new.guest_score>new.host_score then
    perform dm_private.team_score(new.guest_id,'duel','sapan-duel',new.id);
  end if;
  return new;
end $$;

revoke all on function dm_private.team_sapan_finished() from public,anon,authenticated;
create trigger team_sapan_finished after update of state on dm_private.sapan_matches
for each row when (old.state='playing' and new.state='finished')
execute function dm_private.team_sapan_finished();
