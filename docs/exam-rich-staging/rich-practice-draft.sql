-- STAGING ONLY. Not an auto-applied migration. No bank payload, credentials or IDs.
-- Apply only on an explicitly verified disposable/staging database after review.
BEGIN;
DO $guard$
BEGIN
 IF md5(pg_get_functiondef('public.dm_exam_bank(text,text,jsonb)'::regprocedure)) IS DISTINCT FROM '23b7bdd1db0a215fddf84d4724526502' THEN
  RAISE EXCEPTION 'dm_exam_bank changed: review and rebase before applying';
 END IF;
END $guard$;
CREATE TABLE dm_private.exam_rich_practice (
 program text PRIMARY KEY CHECK (program IN ('standard','cyd')),
 revision text NOT NULL CHECK (length(revision) BETWEEN 1 AND 100),
 enabled boolean NOT NULL DEFAULT false,
 bank jsonb NOT NULL CHECK (
  jsonb_typeof(bank) = 'object' AND octet_length(bank::text) <= 8000000
  AND coalesce(bank->>'program','standard') = program
  AND (bank->>'status') IS NOT DISTINCT FROM 'editorial-draft'
  AND (bank->>'term') IS NOT DISTINCT FROM '1'
  AND (bank->>'exam') IS NOT DISTINCT FROM '2'
  AND jsonb_typeof(bank->'scenarios') IS NOT DISTINCT FROM 'object'
  AND jsonb_typeof(bank->'groups') IS NOT DISTINCT FROM 'array'
  AND jsonb_array_length(bank->'groups') BETWEEN 1 AND 3000
 ),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dm_private.exam_rich_practice ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dm_private.exam_rich_practice FROM PUBLIC, anon, authenticated, service_role;
-- No policies: only the owner/explicit privileged deployment role may seed this table.
-- Preserve existing RPC grants: the existing hashed portal-session credential is mandatory.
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
 if actor is null or not dm_private.studio_pilot_allowed(actor) then return '{"ok":false,"error":"unauthorized"}';end if;
 if not admin and not dm_private.studio_member(actor) then return '{"ok":false,"error":"premium"}';end if;
 if operation='list' then
  if jsonb_typeof(payload) is distinct from 'object' then return '{"ok":false,"error":"invalid"}';end if;
  if payload ? 'richProgram' then
   rich_program:=payload->>'richProgram';
   if jsonb_typeof(payload->'richProgram') is distinct from 'string' or rich_program not in ('standard','cyd') then return '{"ok":false,"error":"invalid"}';end if;
  end if;
  select coalesce(jsonb_agg(program order by program),'[]'::jsonb) into rich_programs from dm_private.exam_rich_practice where enabled;
  if rich_program is not null then select bank into rich_bank from dm_private.exam_rich_practice where enabled and program=rich_program;end if;
 elsif not admin then return '{"ok":false,"error":"forbidden"}';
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
 return jsonb_build_object('ok',true,'admin',admin,'items',items,'practice',
 case when operation='list' then (select bank from dm_private.exam_practice where id) end)
 || case when operation='list' then jsonb_build_object('richPrograms',rich_programs,'richPractice',rich_bank) else '{}'::jsonb end;
end $function$;
COMMIT;
