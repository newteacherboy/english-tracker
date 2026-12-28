-- Only a live teacher session on its own claimed board can open classroom resources.
create or replace function dm_private.paired_resource_teacher(credential text)
returns uuid language sql stable security invoker set search_path='' as $$
 select s.teacher_id
 from public.portal_sessions s
 join public.smartboard_pairings p on p.id=s.smartboard_pairing_id
 join public.teacher_portal_access a on a.id=s.teacher_portal_access_id
 join public.teachers t on t.id=s.teacher_id
 where length(credential) between 16 and 512
 and s.token_hash=encode(extensions.digest(credential,'sha256'),'hex')
 and s.role='teacher' and s.session_scope='smartboard' and s.expires_at>now()
 and p.status='claimed' and p.board_expires_at>now()
 and p.approved_teacher_id=t.id and p.approved_access_id=a.id
 and a.teacher_id=t.id and a.state='approved' and a.version=p.approved_access_version
 and a.version=s.teacher_portal_version and t.active and t.frozen_at is null
$$;
revoke all on function dm_private.paired_resource_teacher(text) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.dm_exam_bank(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; admin boolean; items jsonb; rich_program text; rich_programs jsonb; rich_bank jsonb;
begin
 if length(credential) between 16 and 512 then
 select t.id,coalesce(t.is_admin,false) into actor,admin
 from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null and operation in ('list') then
  actor:=dm_private.paired_resource_teacher(credential);
  admin:=false;
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;

 if operation='list' then
  if jsonb_typeof(payload) is distinct from 'object' then return '{"ok":false,"error":"invalid"}';end if;
  if payload ? 'richProgram' then
   rich_program:=payload->>'richProgram';
   if jsonb_typeof(payload->'richProgram') is distinct from 'string' or rich_program not in ('standard','cyd') then return '{"ok":false,"error":"invalid"}';end if;
  end if;
  select coalesce(jsonb_agg(program order by program),'[]'::jsonb) into rich_programs from dm_private.exam_rich_practice where enabled;
  if rich_program is not null then select bank into rich_bank from dm_private.exam_rich_practice where enabled and program=rich_program;end if;
 elsif not admin or not dm_private.studio_pilot_allowed(actor) then return '{"ok":false,"error":"forbidden"}';
 elsif operation='submit' then
 if jsonb_typeof(payload->'q') is distinct from 'array' or coalesce(payload->>'level','1') not in ('0','1','2') then return '{"ok":false,"error":"invalid"}';end if;
 if jsonb_array_length(payload->'q')<>3 or not exists(select from dm_private.exam_practice e where (e.bank->(payload->>'g')) ? (payload->>'c'))
 or exists(select from jsonb_array_elements(payload->'q') x where jsonb_typeof(x)<>'string' or length(trim(x#>>'{}')) not between 1 and 900)
 or (payload->'q'->>2) !~ '^[^;]+;[^;]+$' then return '{"ok":false,"error":"invalid"}'; end if;
 insert into dm_private.teacher_exam_items(grade,code,body,author,difficulty) values((payload->>'g')::int,payload->>'c',payload->'q',actor,coalesce((payload->>'level')::int,1)) on conflict do nothing;
 if not found then return '{"ok":false,"error":"duplicate"}';end if;
 elsif operation in ('approve','retire') then
 update dm_private.teacher_exam_items set state=case when operation='approve' then 'approved' else 'retired' end,updated_at=now() where id=(payload->>'id')::uuid;
 if not found then return '{"ok":false,"error":"missing"}';end if;
 else return '{"ok":false,"error":"invalid"}';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'grade',grade,'code',code,'body',body,'level',difficulty,'state',state) order by updated_at desc),'[]') into items from dm_private.teacher_exam_items where admin or state='approved';
 return jsonb_build_object('ok',true,'admin',admin and dm_private.studio_pilot_allowed(actor),'items',items,'practice',
 case when operation='list' then (select bank from dm_private.exam_practice where id) end)
 || case when operation='list' then jsonb_build_object('richPrograms',rich_programs,'richPractice',rich_bank) else '{}'::jsonb end;
end $function$
;
CREATE OR REPLACE FUNCTION public.dm_ready_written_exams(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; admin boolean; docs jsonb; file_id uuid; file_kind text;
begin
 if length(credential) between 16 and 512 then
 select t.id,coalesce(t.is_admin,false) into actor,admin
 from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 end if;
 if actor is null and operation in ('list','file') then
  actor:=dm_private.paired_resource_teacher(credential);
  admin:=false;
 end if;
 if actor is null then return '{"ok":false,"error":"unauthorized"}';end if;

 if operation='list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'grade',e.grade,'term',e.term,'exam',e.exam_no,'title',e.title,'year',e.school_year,'scenario',e.scenario,'description',e.description,'files',(select jsonb_agg(f.kind order by f.kind) from dm_private.ready_written_exam_files f where f.exam_id=e.id)) order by e.grade,e.term,e.exam_no,e.created_at desc),'[]'::jsonb)
   into docs from dm_private.ready_written_exams e where e.published and exists(select 1 from dm_private.ready_written_exam_files f where f.exam_id=e.id and f.kind='student_pdf');
   return jsonb_build_object('ok',true,'items',docs);
 elsif operation='file' then
   if coalesce(payload->>'id','') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return '{"ok":false,"error":"invalid"}'; end if;
   file_id:=(payload->>'id')::uuid; file_kind:=payload->>'kind';
   select jsonb_build_object('ok',true,'filename',f.filename,'content',encode(f.content,'base64')) into docs
   from dm_private.ready_written_exam_files f join dm_private.ready_written_exams e on e.id=f.exam_id
   where f.exam_id=file_id and f.kind=file_kind and e.published and exists(select 1 from dm_private.ready_written_exam_files sf where sf.exam_id=e.id and sf.kind='student_pdf');
   if docs is not null and not dm_private.daily_take(actor,'exam',array['ready:'||file_id::text]) then return '{"ok":false,"error":"quota"}';end if;
   return coalesce(docs,'{"ok":false,"error":"missing"}'::jsonb);
 end if;
 return '{"ok":false,"error":"invalid"}';
end $function$
;
CREATE OR REPLACE FUNCTION public.dm_teacher_daily(credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t uuid:=dm_private.daily_actor(credential); d date:=(now() at time zone 'Europe/Istanbul')::date;
 f text:=payload->>'feature'; paid boolean; items text[]; ad uuid; counts jsonb; ads boolean;
begin
 if t is null and (operation='status' or (operation='use' and f='exam')) then
   t:=dm_private.paired_resource_teacher(credential);
 end if;
 if t is null then return '{"ok":false,"error":"unauthorized"}';end if;
 paid:=dm_private.studio_pilot_allowed(t);
 ads:=not exists(select from public.dm_ad_settings where key='android' and (settings->>'enabled'='false' or settings->>'rewarded'='false'));
 if operation='use' then
  if f is null or f not in ('exam','certificate') or jsonb_typeof(payload->'items') is distinct from 'array' then return '{"ok":false,"error":"invalid"}';end if;
  items:=array(select jsonb_array_elements_text(payload->'items'));
  if cardinality(items) not between 1 and (case f when 'exam' then 1 else 100 end) or exists(select from unnest(items) x where x is null or x !~ '^[a-f0-9]{64}$') then return '{"ok":false,"error":"invalid"}';end if;
  if not dm_private.daily_take(t,f,items) then return '{"ok":false,"error":"quota"}';end if;
 elsif operation='ad' then
  if paid or not ads or f is null or f not in ('exam','certificate','homework') then return '{"ok":false,"error":"invalid"}';end if;
  perform pg_advisory_xact_lock(hashtext('daily:'||t::text||f));
  if dm_private.daily_left(t,f)>0 then return '{"ok":false,"error":"available"}';end if;
  select id into ad from dm_private.teacher_daily_ad where teacher=t and day=d and feature=f and tx is null and created>now()-interval '5 minutes' order by created desc limit 1;
  if ad is null then insert into dm_private.teacher_daily_ad(teacher,day,feature) values(t,d,f) returning id into ad;end if;
 elsif operation is distinct from 'status' then return '{"ok":false,"error":"invalid"}';end if;
 select jsonb_object_agg(k,dm_private.daily_left(t,k)) into counts from unnest(array['exam','certificate','homework']) k;
 return jsonb_build_object('ok',true,'allowed',true,'paid',paid,'day',d,'left',counts,'ad',ad,'ads',ads);
end $function$
;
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
   elsif is_board and coalesce(payload->>'screen','') not in ('home','study','games','class-games','topic-games','presentations','content','exams','annual-plans') then return '{"invalid":true}';
   elsif payload->>'screen' in ('home','study','games','class-games','topic-games','content','exams','annual-plans','worksheet','lesson-book','theme-pack','homework','homework-new','homework-list','league','presentations','oral','performance','classes') then payload:=jsonb_build_object('screen',payload->>'screen','page',1);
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
