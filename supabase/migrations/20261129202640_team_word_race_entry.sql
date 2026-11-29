-- Explicit Team entry binds Word Race to the existing duel contribution ledger.
create function public.dm_team_word_race_start(
 p_token text, p_ticket uuid, p_op text, p_race uuid default null, p_data jsonb default '{}'::jsonb
) returns jsonb
language plpgsql security definer set search_path='' as $$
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
 result:=public.dm_word_race(p_token,p_op,p_race,p_data);
 if result->>'id' is not null and coalesce((result->>'ok')::boolean,false) then
  select * into race from public.dm_word_races r where r.id=(result->>'id')::uuid;
  if (race.host_id=actor.id and race.created_at>=ticket.issued_at)
   or (race.guest_id=actor.id and race.start_at>=ticket.issued_at) then
   perform dm_private.team_bind(actor.id,p_ticket,'duel','word-race',race.id);
  end if;
 end if;
 return result;
end
$$;

create function dm_private.team_word_race_finished() returns trigger
language plpgsql security definer set search_path='' as $$
declare total integer; host_correct integer; guest_correct integer;
begin
 if old.state is distinct from 'finished' and new.state='finished' then
  select count(*) into total from jsonb_array_elements(new.course) e where e->>'k'='word' and (e->>'right')::boolean;
  host_correct:=coalesce((new.host_score->>'correct')::integer,0);
  guest_correct:=coalesce((new.guest_score->>'correct')::integer,0);
  if total>0 and host_correct>0 and host_correct*100>=total*60 then
   perform dm_private.team_score(new.host_id,'duel','word-race',new.id);
  end if;
  if total>0 and new.guest_id is not null and guest_correct>0 and guest_correct*100>=total*60 then
   perform dm_private.team_score(new.guest_id,'duel','word-race',new.id);
  end if;
 end if;
 return new;
end
$$;

revoke all on function public.dm_team_word_race_start(text,uuid,text,uuid,jsonb),
 dm_private.team_word_race_finished() from public,anon,authenticated;
grant execute on function public.dm_team_word_race_start(text,uuid,text,uuid,jsonb) to anon,authenticated;
create trigger dm_team_word_race_finished after update of state on public.dm_word_races
 for each row execute function dm_private.team_word_race_finished();
