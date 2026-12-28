CREATE OR REPLACE FUNCTION public.dm_board_remote(pair_id uuid, credential text, operation text, revision integer DEFAULT '-1'::integer, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 p public.smartboard_pairings; s public.portal_sessions; is_board boolean;
begin
 if length(credential) not between 16 and 512 then return '{"ended":true}'; end if;
 select * into s from public.portal_sessions where token_hash=encode(extensions.digest(credential,'sha256'),'hex') and expires_at>now();
 if not found then return '{"ended":true}'; end if;
 select * into p from public.smartboard_pairings where id=pair_id;
 if not found or p.status not in ('approved','claimed') or coalesce(p.board_expires_at,p.approved_at+interval '1 hour')<=now() then return '{"ended":true}'; end if;
 is_board:=s.session_scope='smartboard';
 if not exists(select 1 from public.teacher_portal_access g join public.teachers t on t.id=g.teacher_id
   where g.id=p.approved_access_id and g.teacher_id=p.approved_teacher_id and g.version=p.approved_access_version
   and g.state='approved' and t.active and t.frozen_at is null and (
     (is_board and s.role='teacher' and s.smartboard_pairing_id=p.id and s.teacher_portal_access_id=g.id and s.teacher_portal_version=g.version)
     or (not is_board and s.role='teacher' and s.teacher_id=g.teacher_id and
       ((s.teacher_portal_access_id=g.id and s.teacher_portal_version=g.version) or (s.teacher_portal_access_id is null and g.student_id is null)))
     or (not is_board and s.role='student' and s.teacher_portal_access_id is null and s.student_id=g.student_id
       and exists(select 1 from public.students st where st.id=s.student_id and st.status='approved' and st.frozen_at is null))
   )) then return '{"ended":true}'; end if;
 if (operation='set' and not is_board) or (operation='panel_route' and is_board) then
   if payload->>'screen'='presentations' and payload ? 'book' then
     if coalesce(payload->>'book','') not in ('2','3','4','4m','5','5a','5b','6','6c','7','7c','7m','8','8c','8m','9','10','11','11y','12')
       or (payload ? 'unit' and coalesce(payload->>'unit','') !~ '^[1-9][0-9]{0,2}$')
       or (payload ? 'slide' and (not (payload ? 'unit') or coalesce(payload->>'slide','') !~ '^[1-9][0-9]{0,2}$'))
       or coalesce(payload->>'focus','0') !~ '^[0-9]{1,3}$'
       or coalesce(payload->>'guide','0') !~ '^[0-9]{1,3}$'
       or (payload ? 'reveal' and (not (payload ? 'slide') or coalesce(payload->>'reveal','') not in ('guide','example','step')))
       then return '{"invalid":true}';end if;
     payload:=jsonb_strip_nulls(jsonb_build_object('screen','presentations','book',payload->>'book','unit',(payload->>'unit')::int,
       'slide',(payload->>'slide')::int,'focus',(payload->>'focus')::int,'guide',(payload->>'guide')::int,'reveal',payload->>'reveal'));
   elsif payload->>'screen'='home' and payload ? 'classId' then
     if coalesce(payload->>'classId','') !~ '^[0-9a-zA-Z/-]{1,64}$' then return '{"invalid":true}';end if;
     payload:=jsonb_build_object('screen','home','classId',payload->>'classId');
   elsif is_board and coalesce(payload->>'screen','') not in ('home','study','games','class-games','topic-games','presentations','content') then return '{"invalid":true}';
   elsif payload->>'screen' in ('home','study','games','class-games','topic-games','content','worksheet','lesson-book','theme-pack','homework','homework-new','homework-list','league','presentations','oral','performance','classes') then payload:=jsonb_build_object('screen',payload->>'screen','page',1);
   elsif payload->>'screen'='game' and payload->>'game' in ('word','quiz','match','quick')
     and payload->>'grade' ~ '^([1-9]|1[0-2])$' and payload->>'unit' ~ '^([1-9]|[1-4][0-9]|50)$'
     and payload->>'page' ~ '^([1-9]|10)$' and jsonb_typeof(payload->'round')='string' and payload->>'round' ~ '^[a-f0-9-]{36}$' then
       payload:=jsonb_build_object('screen','game','game',payload->>'game','grade',(payload->>'grade')::int,'unit',(payload->>'unit')::int,'page',(payload->>'page')::int,'round',payload->>'round');
   elsif payload->>'screen'='classroom' and payload->>'game' in ('castle','tug','cards','wheel','sentence','goal')
     and payload->>'grade' ~ '^([1-9]|1[0-2])$' and payload->>'unit' ~ '^([1-9]|[1-4][0-9]|50)$'
     and payload->>'phase' in ('setup','start') then
     payload:=jsonb_build_object('screen','classroom','game',payload->>'game','grade',(payload->>'grade')::int,'unit',(payload->>'unit')::int,'phase',payload->>'phase');
   elsif payload->>'screen'='lesson' and payload->>'level' in ('A1','A2','B1','B2')
     and payload->>'category' in ('grammar','vocab','comm','pron') and length(payload->>'topic') between 1 and 180
     and exists(select from public.lesson_topics l where l.active and l.level=payload->>'level'
         and l.category=payload->>'category' and l.topic_name=payload->>'topic') then
     payload:=jsonb_build_object('screen','lesson','level',payload->>'level','category',payload->>'category','topic',payload->>'topic');
   else return '{"invalid":true}'; end if;
   update public.smartboard_pairings set remote_seq=remote_seq+1,remote_target=payload,remote_error=false,
      remote_seen=case when is_board then remote_seq+1 else remote_seen end,
      remote_ping=case when is_board then now() else remote_ping end
    where id=p.id and remote_seq=revision and (not is_board or remote_seen=revision) and status='claimed' and board_expires_at>now() returning * into p;
   if not found then return '{"retry":true}'; end if;
 -- The paired board can advance only the current quick activity.
 elsif operation='board_next' and is_board then
   update public.smartboard_pairings
    set remote_seq=remote_seq+1,remote_error=false,
        remote_target=remote_target||case when remote_target->>'page'='10'
         then jsonb_build_object('page',1,'round',gen_random_uuid()::text)
         else jsonb_build_object('page',(remote_target->>'page')::int+1)
        end
    where id=p.id and remote_seq=revision and status='claimed' and board_expires_at>now()
      and remote_target->>'screen'='game' and remote_target->>'page' ~ '^([1-9]|10)$'
    returning * into p;
   if not found then return '{"retry":true}'; end if;
 elsif operation='board_route' and is_board and payload->>'screen' in ('home','study','games','league') then
   update public.smartboard_pairings set remote_seq=remote_seq+1,remote_seen=remote_seq+1,remote_ping=now(),
    remote_error=false,remote_target=jsonb_build_object('screen',payload->>'screen','page',1)
    where id=p.id and remote_seq=revision and remote_seen=revision and status='claimed' and board_expires_at>now() returning * into p;
   if not found then return '{"retry":true}'; end if;
 elsif operation='ack' and is_board and length(payload::text)<4096 and jsonb_typeof(payload->'units')='object' then
   update public.smartboard_pairings set remote_ping=now(),remote_seen=revision,remote_units=payload->'units',remote_error=payload->'error'='true'::jsonb
    where id=p.id and remote_seq=revision and status='claimed' and board_expires_at>now() returning * into p;
   if not found then return '{"retry":true}'; end if;
 elsif operation<>'read' then return '{"invalid":true}'; end if;
 return jsonb_build_object('seq',p.remote_seq,'target',p.remote_target,'seen',p.remote_seen,'recent',coalesce(p.remote_ping>now()-interval '30 seconds',false),'units',p.remote_units,'error',p.remote_error);
end $function$
;
