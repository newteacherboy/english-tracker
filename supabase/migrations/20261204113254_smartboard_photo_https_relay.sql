alter table public.smartboard_pairings add column if not exists remote_photo_relay jsonb;
create unlogged table if not exists public.dm_board_photo_buffer (
 pairing_id uuid primary key references public.smartboard_pairings(id) on delete cascade,
 photo_id uuid not null, image_data bytea not null check (octet_length(image_data) between 4 and 409600),
 expires_at timestamptz not null
);
alter table public.dm_board_photo_buffer enable row level security;
revoke all on table public.dm_board_photo_buffer from public, anon, authenticated;
create index if not exists dm_board_photo_buffer_expiry on public.dm_board_photo_buffer(expires_at);
create or replace function public.dm_board_photo_relay(pair_id uuid, credential text, operation text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 authorized jsonb; board_role boolean; p public.smartboard_pairings; meta jsonb;
 photo uuid; img bytea; cmd text; z integer; r integer;
begin
 if credential is null or length(credential) not between 16 and 512 then return '{"ended":true}'::jsonb; end if;
 authorized:=public.dm_board_remote(pair_id,credential,'read',-1,'{}');
 if authorized->>'ended'='true' then return '{"ended":true}'::jsonb; end if;
 select session_scope='smartboard' into board_role from public.portal_sessions
 where token_hash=encode(extensions.digest(credential,'sha256'),'hex') and expires_at>now();
 if not found or board_role is null then return '{"ended":true}'::jsonb; end if;
 select * into p from public.smartboard_pairings where id=pair_id and status='claimed' and board_expires_at>now() for update;
 if not found then return '{"ended":true}'::jsonb; end if;
 meta:=p.remote_photo_relay;
 if coalesce(payload->>'id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then return '{"invalid":true}'::jsonb; end if;
 photo:=(payload->>'id')::uuid;
 if operation='put' and not board_role then
   if p.remote_ping is null or p.remote_ping<now()-interval '30 seconds' then return '{"offline":true}'::jsonb; end if;
   if meta is not null and (meta->>'created')::timestamptz>now()-interval '2 seconds' then return '{"retry":true}'::jsonb; end if;
   if jsonb_typeof(payload->'image') is distinct from 'string' then return '{"invalid":true}'::jsonb; end if;
   if coalesce(length(payload->>'image'),0) not between 8 and 546136 then return '{"invalid":true}'::jsonb; end if;
   begin img:=decode(payload->>'image','base64'); exception when others then return '{"invalid":true}'::jsonb; end;
   if octet_length(img) not between 4 and 409600 or substring(img from 1 for 3)<>decode('ffd8ff','hex') then return '{"invalid":true}'::jsonb; end if;
   insert into public.dm_board_photo_buffer(pairing_id,photo_id,image_data,expires_at) values(pair_id,photo,img,now()+interval '60 seconds')
     on conflict(pairing_id) do update set photo_id=excluded.photo_id,image_data=excluded.image_data,expires_at=excluded.expires_at;
   meta:=jsonb_build_object('id',photo,'state','pending','created',now(),'until',now()+interval '60 seconds','zoom',4,'rotation',0);
   update public.smartboard_pairings set remote_photo_relay=meta where id=pair_id;
   return '{"ok":true}'::jsonb;
 end if;
 if meta is null or meta->>'id'<>photo::text then return '{"invalid":true}'::jsonb; end if;
 if operation='get' and board_role and meta->>'state'='pending' then
   select image_data into img from public.dm_board_photo_buffer where pairing_id=pair_id and photo_id=photo and expires_at>now();
   if not found then return '{"expired":true}'::jsonb; end if;
   return jsonb_build_object('ok',true,'image',replace(encode(img,'base64'),chr(10),''));
 elsif operation='shown' and board_role and meta->>'state'='pending' then
   delete from public.dm_board_photo_buffer where pairing_id=pair_id and photo_id=photo and expires_at>now();
   if not found then return '{"expired":true}'::jsonb; end if;
   meta:=jsonb_set(meta,'{state}','"shown"');
 elsif operation='close' then
   delete from public.dm_board_photo_buffer where pairing_id=pair_id and photo_id=photo;
   meta:=jsonb_set(meta,'{state}','"closed"');
 elsif operation='control' and not board_role and meta->>'state'='shown' then
   cmd:=payload->>'cmd';z:=(meta->>'zoom')::integer;r:=(meta->>'rotation')::integer;
   if cmd='plus' then z:=least(12,z+1);
   elsif cmd='minus' then z:=greatest(2,z-1);
   elsif cmd='fit' then z:=4;r:=0;
   elsif cmd='rotate' then r:=(r+90)%360;
   else return '{"invalid":true}'::jsonb; end if;
   meta:=meta||jsonb_build_object('zoom',z,'rotation',r);
 else return '{"invalid":true}'::jsonb; end if;
 update public.smartboard_pairings set remote_photo_relay=meta where id=pair_id;
 return jsonb_build_object('ok',true);
end;
$$;
revoke all on function public.dm_board_photo_relay(uuid,text,text,jsonb) from public;
grant execute on function public.dm_board_photo_relay(uuid,text,text,jsonb) to anon,authenticated;
select cron.schedule('dm-board-photo-buffer-expiry','* * * * *',$job$delete from public.dm_board_photo_buffer b where b.expires_at<=now() or exists(select 1 from public.smartboard_pairings p where p.id=b.pairing_id and (p.status<>'claimed' or p.board_expires_at<=now()))$job$);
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
 if operation='set' and not is_board then
   if payload->>'screen' in ('study','games') then payload:=jsonb_build_object('screen',payload->>'screen','page',1);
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
   update public.smartboard_pairings set remote_seq=remote_seq+1,remote_target=payload,remote_error=false
    where id=p.id and remote_seq=revision and status='claimed' and board_expires_at>now() returning * into p;
   if not found then return '{"retry":true}'; end if;
 elsif operation='board_route' and is_board and payload->>'screen' in ('study','games') then
   update public.smartboard_pairings set remote_seq=remote_seq+1,remote_seen=remote_seq+1,remote_ping=now(),
    remote_error=false,remote_target=jsonb_build_object('screen',payload->>'screen','page',1)
    where id=p.id and remote_seq=revision and remote_seen=revision and status='claimed' and board_expires_at>now() returning * into p;
   if not found then return '{"retry":true}'; end if;
 elsif operation='ack' and is_board and length(payload::text)<4096 and jsonb_typeof(payload->'units')='object' then
   update public.smartboard_pairings set remote_ping=now(),remote_seen=revision,remote_units=payload->'units',remote_error=payload->'error'='true'::jsonb
    where id=p.id and remote_seq=revision and status='claimed' and board_expires_at>now() returning * into p;
   if not found then return '{"retry":true}'; end if;
 elsif operation<>'read' then return '{"invalid":true}'; end if;
 return jsonb_build_object('seq',p.remote_seq,'target',p.remote_target,'seen',p.remote_seen,'recent',coalesce(p.remote_ping>now()-interval '30 seconds',false),'units',p.remote_units,'error',p.remote_error) ||
 case when p.remote_photo_until>now() and p.status='claimed' then
   case when is_board and p.remote_photo_answer is null and p.remote_photo_offer is not null
     then jsonb_build_object('photoSignal',p.remote_photo_offer)
     when not is_board and p.remote_photo_answer is not null
     then jsonb_build_object('photoSignal',p.remote_photo_answer)
     else '{}'::jsonb end
 else '{}'::jsonb end ||
 case when p.remote_photo_relay is not null and p.status='claimed'
 then jsonb_build_object('photoRelay',case when p.remote_photo_relay->>'state'='pending' and (p.remote_photo_relay->>'until')::timestamptz<=now() then jsonb_set(p.remote_photo_relay,'{state}','"closed"') else p.remote_photo_relay end)
 else '{}'::jsonb end;
end $function$;

